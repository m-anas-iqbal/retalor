import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {loginApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {
  authenticateWithBiometrics,
  getBiometricStatus,
  saveBiometricCredentials,
  type BiometricStatus,
} from '../../utils/biometricAuth';
import {useLang} from '../../utils/i18n';
import {loadRememberedEmail, saveRememberedEmail} from '../../utils/sessionStorage';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function LoginScreen({navigate, initialParams, onAuthenticated}: AuthScreenProps) {
  const {t} = useLang();
  const [email, setEmail] = useState(initialParams?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [biometricStatus, setBiometricStatus] = useState<BiometricStatus>({
    available: false,
    hasCredentials: false,
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialParams?.message ?? '');

  useEffect(() => {
    let active = true;

    getBiometricStatus().then(status => {
      if (active) {
        setBiometricStatus(status);
      }
    });

    if (!initialParams?.email) {
      loadRememberedEmail().then(savedEmail => {
        if (active && savedEmail) {
          setEmail(prev => prev || savedEmail);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [initialParams?.email]);

  async function submit() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const response = await loginApi(normalizedEmail, password);
      saveRememberedEmail(rememberMe ? normalizedEmail : null);
      if (rememberMe && biometricStatus.available && normalizedEmail && password) {
        await saveBiometricCredentials(normalizedEmail, password);
      }
      onAuthenticated(response.data!.access_token, response.data!.user, response.data!.user.shops?.[0], rememberMe);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Login failed.', 'Dakhila nakaam raha.', 'لاگ ان ناکام رہا۔'));
    } finally {
      setLoading(false);
    }
  }

  async function submitBiometric() {
    setBiometricLoading(true);
    setError('');
    setSuccess('');

    try {
      const authResult = await authenticateWithBiometrics(
        t('Fingerprint Login', 'Fingerprint Dakhila', 'فنگر پرنٹ لاگ ان'),
        biometricStatus.email
          ? t(
              `Verify fingerprint for ${biometricStatus.email}`,
              `${biometricStatus.email} ke liye fingerprint lagayein`,
              `${biometricStatus.email} کے لیے فنگر پرنٹ تصدیق کریں`,
            )
          : t('Verify your fingerprint to sign in', 'Dakhil hone ke liye fingerprint lagayein', 'لاگ ان کے لیے فنگر پرنٹ لگائیں'),
        t('Cancel', 'Mansookh', 'منسوخ'),
      );

      if (authResult.cancelled) {
        return;
      }
      if (!authResult.credentials) {
        setError(
          authResult.error ||
            t('Fingerprint login failed.', 'Fingerprint dakhila nakaam raha.', 'فنگر پرنٹ لاگ ان ناکام رہا۔'),
        );
        return;
      }

      const response = await loginApi(authResult.credentials.email, authResult.credentials.password);
      saveRememberedEmail(authResult.credentials.email);
      onAuthenticated(response.data!.access_token, response.data!.user, response.data!.user.shops?.[0], true);
    } catch (exception) {
      setError(
        exception instanceof Error
          ? exception.message
          : t(
              'Fingerprint login failed. Please sign in with password once.',
              'Fingerprint se dakhila nahi hua. Ek baar password se login karein.',
              'فنگر پرنٹ سے لاگ ان نہیں ہوا۔ ایک بار پاس ورڈ سے لاگ ان کریں۔',
            ),
      );
    } finally {
      setBiometricLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Welcome back', 'Khush Aamdeed', 'خوش آمدید')}
      copy={t('Sign in to manage your shop accounts, sales, and inventory.', 'Apni dukaan ka hisaab, bikri aur maal dekhne ke liye dakhil hon.', 'اپنی دکان کا حساب، فروخت اور اسٹاک دیکھنے کے لیے لاگ ان کریں۔')}>
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Barqi Pata', 'ای میل')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <View style={styles.passwordWrap}>
        <Field
          label={t('Password', 'Khufiya Lafz', 'پاس ورڈ')}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Enter your password', 'Apna khufiya lafz likhein', 'اپنا پاس ورڈ درج کریں')}
          secureTextEntry={!showPassword}
        />
        <Pressable
          onPress={() => setShowPassword(prev => !prev)}
          style={styles.toggleBtn}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
          <Text style={styles.toggleText}>{showPassword ? t('Hide', 'Chhupayein', 'چھپائیں') : t('Show', 'Dikhayein', 'دکھائیں')}</Text>
        </Pressable>
      </View>
      <Pressable
        onPress={() => setRememberMe(prev => !prev)}
        style={styles.rememberRow}
        accessibilityRole="checkbox"
        accessibilityState={{checked: rememberMe}}>
        <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
          {rememberMe ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
        <Text style={styles.rememberLabel}>
          {t('Remember me', 'Mujhe yaad rakhein', 'مجھے یاد رکھیں')}
        </Text>
      </Pressable>
      <Button title={t('Sign In', 'Dakhil Hon', 'لاگ ان کریں')} onPress={submit} loading={loading} />
      {biometricStatus.available && biometricStatus.hasCredentials ? (
        <Button
          title={t('Login with Fingerprint', 'Fingerprint se Dakhil Hon', 'فنگر پرنٹ سے لاگ ان کریں')}
          variant="secondary"
          onPress={submitBiometric}
          loading={biometricLoading}
        />
      ) : null}
      {__DEV__ ? (
        <Button
          title={t('Fill Demo Owner (demo-owner@retalors.test)', 'Namoona Malik Bharein (demo-owner@retalors.test)', 'ڈیمو مالک بھریں (demo-owner@retalors.test)')}
          variant="secondary"
          onPress={() => {
            setEmail('demo-owner@retalors.test');
            setPassword('password');
            setError('');
            setSuccess('');
          }}
        />
      ) : null}
      <AuthLinks navigate={navigate} currentRoute="login" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  passwordWrap: {
    position: 'relative',
  },
  toggleBtn: {
    position: 'absolute',
    right: 10,
    top: 28,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  toggleText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  rememberRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
    marginTop: 2,
    paddingVertical: 4,
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 6,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 15,
  },
  rememberLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
});
