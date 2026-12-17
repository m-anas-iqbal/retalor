package com.retalorsmobile

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import org.json.JSONObject
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class BiometricAuthModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val PREFS_NAME = "retalors_biometric_prefs"
    private const val KEY_PAYLOAD = "encrypted_payload"
    private const val KEY_IV = "encrypted_iv"
    private const val KEY_EMAIL = "biometric_email"
    private const val KEYSTORE_ALIAS = "retalors_biometric_aes_key_v1"
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val AUTHENTICATORS =
      BiometricManager.Authenticators.BIOMETRIC_STRONG or
        BiometricManager.Authenticators.BIOMETRIC_WEAK
  }

  override fun getName(): String = "BiometricAuth"

  private fun prefs() = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun canUseBiometrics(): Boolean {
    val manager = BiometricManager.from(reactContext)
    return manager.canAuthenticate(AUTHENTICATORS) == BiometricManager.BIOMETRIC_SUCCESS
  }

  private fun getOrCreateSecretKey(): SecretKey {
    val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
    val existing = keyStore.getKey(KEYSTORE_ALIAS, null) as? SecretKey
    if (existing != null) {
      return existing
    }

    val keyGenerator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    val spec =
      KeyGenParameterSpec.Builder(
        KEYSTORE_ALIAS,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
      )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build()

    keyGenerator.init(spec)
    return keyGenerator.generateKey()
  }

  private fun encryptString(plainText: String): Pair<String, String> {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSecretKey())
    val encrypted = cipher.doFinal(plainText.toByteArray(Charsets.UTF_8))
    val payloadB64 = Base64.encodeToString(encrypted, Base64.NO_WRAP)
    val ivB64 = Base64.encodeToString(cipher.iv, Base64.NO_WRAP)
    return payloadB64 to ivB64
  }

  private fun decryptString(payloadB64: String, ivB64: String): String {
    val cipher = Cipher.getInstance(TRANSFORMATION)
    val iv = Base64.decode(ivB64, Base64.NO_WRAP)
    val encrypted = Base64.decode(payloadB64, Base64.NO_WRAP)
    cipher.init(Cipher.DECRYPT_MODE, getOrCreateSecretKey(), GCMParameterSpec(128, iv))
    return String(cipher.doFinal(encrypted), Charsets.UTF_8)
  }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    try {
      val available = canUseBiometrics()
      val sp = prefs()
      val hasCredentials =
        !sp.getString(KEY_PAYLOAD, null).isNullOrEmpty() &&
          !sp.getString(KEY_IV, null).isNullOrEmpty()
      val email = sp.getString(KEY_EMAIL, "") ?: ""

      val result = Arguments.createMap().apply {
        putBoolean("available", available)
        putBoolean("hasCredentials", available && hasCredentials)
        putString("email", if (available && hasCredentials) email else "")
      }
      promise.resolve(result)
    } catch (e: Exception) {
      val result = Arguments.createMap().apply {
        putBoolean("available", false)
        putBoolean("hasCredentials", false)
        putString("email", "")
      }
      promise.resolve(result)
    }
  }

  @ReactMethod
  fun saveCredentials(email: String, password: String, promise: Promise) {
    try {
      if (!canUseBiometrics()) {
        promise.resolve(false)
        return
      }

      val normalizedEmail = email.trim().lowercase()
      if (normalizedEmail.isEmpty() || password.isEmpty()) {
        promise.resolve(false)
        return
      }

      val json = JSONObject().apply {
        put("email", normalizedEmail)
        put("password", password)
      }

      val (payloadB64, ivB64) = encryptString(json.toString())
      prefs()
        .edit()
        .putString(KEY_PAYLOAD, payloadB64)
        .putString(KEY_IV, ivB64)
        .putString(KEY_EMAIL, normalizedEmail)
        .apply()

      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun clearCredentials(promise: Promise) {
    try {
      prefs()
        .edit()
        .remove(KEY_PAYLOAD)
        .remove(KEY_IV)
        .remove(KEY_EMAIL)
        .apply()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun authenticateAndGetCredentials(
    title: String,
    subtitle: String,
    cancelText: String,
    promise: Promise,
  ) {
    if (!canUseBiometrics()) {
      promise.reject("UNAVAILABLE", "Biometric authentication is not available on this device.")
      return
    }

    val sp = prefs()
    val payloadB64 = sp.getString(KEY_PAYLOAD, null)
    val ivB64 = sp.getString(KEY_IV, null)
    if (payloadB64.isNullOrEmpty() || ivB64.isNullOrEmpty()) {
      promise.reject("NO_CREDENTIALS", "No saved fingerprint credentials found.")
      return
    }

    val activity = reactContext.currentActivity as? FragmentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Unable to show biometric prompt right now.")
      return
    }

    UiThreadUtil.runOnUiThread {
      try {
        val executor = ContextCompat.getMainExecutor(reactContext)
        val callback =
          object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
              super.onAuthenticationSucceeded(result)
              try {
                val raw = decryptString(payloadB64, ivB64)
                val json = JSONObject(raw)
                val map = Arguments.createMap().apply {
                  putString("email", json.optString("email", ""))
                  putString("password", json.optString("password", ""))
                }
                promise.resolve(map)
              } catch (e: Exception) {
                prefs().edit().clear().apply()
                promise.reject("DECRYPT_FAILED", "Saved fingerprint login expired. Please sign in with password.")
              }
            }

            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
              super.onAuthenticationError(errorCode, errString)
              val cancelled =
                errorCode == BiometricPrompt.ERROR_NEGATIVE_BUTTON ||
                  errorCode == BiometricPrompt.ERROR_USER_CANCELED ||
                  errorCode == BiometricPrompt.ERROR_CANCELED
              promise.reject(
                if (cancelled) "CANCELLED" else "AUTH_ERROR",
                errString.toString(),
              )
            }
          }

        val promptInfo =
          BiometricPrompt.PromptInfo.Builder()
            .setTitle(title.ifBlank { "Fingerprint Login" })
            .setSubtitle(subtitle.ifBlank { "Verify your fingerprint to sign in" })
            .setNegativeButtonText(cancelText.ifBlank { "Cancel" })
            .setAllowedAuthenticators(AUTHENTICATORS)
            .build()

        BiometricPrompt(activity, executor, callback).authenticate(promptInfo)
      } catch (e: Exception) {
        promise.reject("PROMPT_ERROR", e.message ?: "Failed to open biometric prompt.")
      }
    }
  }
}
