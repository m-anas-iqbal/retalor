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
      setError(t('Please enter your email and 6-digit code.', 'Barah-e-karam apna barqi pata aur 6 hindson ka code likhein.', 'براہ کرم اپنا ای میل اور 6 ہندسوں کا کوڈ درج کریں۔'));
      return;
    }

    if (password.length < 8) {
      setError(t('New password must be at least 8 characters.', 'Naya khufiya lafz kam az kam 8 huroof ka hona chahiye.', 'نیا پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔'));
      return;
    }

    if (password !== passwordConfirmation) {
      setError(t('Passwords do not match.', 'Dono khufiya alfaaz aik jaise nahi hain.', 'دونوں پاس ورڈ ایک جیسے نہیں ہیں۔'));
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
        message: t('Password updated! Please sign in with your new password.', 'Khufiya lafz tabdeel ho gaya! Naye khufiya lafz se dakhil hon.', 'پاس ورڈ تبدیل ہو گیا! نئے پاس ورڈ سے لاگ ان کریں۔'),
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Password reset failed.', 'Khufiya lafz tabdeel nahi ho saka.', 'پاس ورڈ تبدیل نہیں ہو سکا۔'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Reset Password', 'Naya Khufiya Lafz Banayein', 'نیا پاس ورڈ بنائیں')}
      copy={t('Enter the 6-digit code sent to your email and set a new password.', 'Barqi pate par aaya hua 6 hindson ka code likhein aur naya khufiya lafz muqarrar karein.', 'ای میل پر موصول ہونے والا 6 ہندسوں کا کوڈ درج کریں اور نیا پاس ورڈ مقرر کریں۔')}>
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Barqi Pata', 'ای میل')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Field
        label={t('6-Digit Code', '6 Hindson ka Code', '6 ہندسوں کا کوڈ')}
        value={otp}
        onChangeText={setOtp}
        placeholder="123456"
        keyboardType="number-pad"
        maxLength={6}
      />
      <View style={styles.passwordWrap}>
        <Field
          label={t('New Password', 'Naya Khufiya Lafz', 'نیا پاس ورڈ')}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Minimum 8 characters', 'Kam az kam 8 huroof', 'کم از کم 8 حروف')}
          secureTextEntry={!showPassword}
        />
        <Pressable onPress={() => setShowPassword(prev => !prev)} style={styles.toggleBtn}>
          <Text style={styles.toggleText}>{showPassword ? t('Hide', 'Chhupayein', 'چھپائیں') : t('Show', 'Dikhayein', 'دکھائیں')}</Text>
        </Pressable>
      </View>
      <Field
        label={t('Confirm New Password', 'Naya Khufiya Lafz Dobara Likhein', 'نئے پاس ورڈ کی تصدیق کریں')}
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        placeholder={t('Re-enter new password', 'Naya khufiya lafz dobara likhein', 'نیا پاس ورڈ دوبارہ درج کریں')}
        secureTextEntry={!showPassword}
      />
      <Button title={t('Reset Password', 'Khufiya Lafz Tabdeel Karein', 'پاس ورڈ تبدیل کریں')} onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} currentRoute="resetPassword" />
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
