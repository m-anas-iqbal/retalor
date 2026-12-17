import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {resetPasswordApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {useLang} from '../../utils/i18n';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ResetPasswordScreen({navigate, initialParams}: AuthScreenProps) {
  const {t} = useLang();
  const [email, setEmail] = useState(initialParams?.email ?? '');
  const [otp, setOtp] = useState(initialParams?.otp ?? '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialParams?.message ?? '');

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail || !cleanOtp) {
      setError(t('Please enter your email and 6-digit OTP.', 'Apna email aur 6-digit OTP likhein.'));
      return;
    }

    if (password.length < 8) {
      setError(t('New password must be at least 8 characters.', 'Naya password kam az kam 8 huroof ka hona chahiye.'));
      return;
    }

    if (password !== passwordConfirmation) {
      setError(t('Passwords do not match.', 'Dono password aik jaise nahi hain.'));
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await resetPasswordApi({
        email: cleanEmail,
        otp: cleanOtp,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate('login', {
        email: cleanEmail,
        message: t('Password updated! Please sign in with your new password.', 'Password tabdeel ho gaya! Naye password se sign in karein.'),
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Password reset failed.', 'Password reset nahi ho saka.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Reset password', 'Naya Password Banayein')}
      copy={t('Enter the 6-digit OTP sent to your email and set a new password.', 'Email par aaya hua 6-digit OTP likhein aur naya password set karein.')}>
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Email')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Field
        label={t('6-Digit OTP', '6-Digit OTP Code')}
        value={otp}
        onChangeText={setOtp}
        placeholder="123456"
        keyboardType="number-pad"
        maxLength={6}
      />
      <View style={styles.passwordWrap}>
        <Field
          label={t('New Password', 'Naya Password')}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Minimum 8 characters', 'Kam az kam 8 huroof')}
          secureTextEntry={!showPassword}
        />
        <Pressable onPress={() => setShowPassword(prev => !prev)} style={styles.toggleBtn}>
          <Text style={styles.toggleText}>{showPassword ? t('Hide', 'Chupayein') : t('Show', 'Dikhayein')}</Text>
        </Pressable>
      </View>
      <Field
        label={t('Confirm New Password', 'Naya Password Dobara Likhein')}
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        placeholder={t('Re-enter new password', 'Naya password dobara likhein')}
        secureTextEntry={!showPassword}
      />
      <Button title={t('Reset Password', 'Password Tabdeel Karein')} onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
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
});
