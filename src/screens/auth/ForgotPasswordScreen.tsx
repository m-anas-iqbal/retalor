import React, {useState} from 'react';
import {forgotPasswordApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import type {AuthScreenProps} from '../../types/navigation';
import {useLang} from '../../utils/i18n';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ForgotPasswordScreen({navigate}: AuthScreenProps) {
  const {t} = useLang();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError(t('Please enter your email address.', 'Apna email address likhein.'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await forgotPasswordApi(cleanEmail);
      const devOtp = response.data?.otp ?? '';
      navigate('resetPassword', {
        email: cleanEmail,
        otp: devOtp,
        message: devOtp
          ? t(`OTP sent to your email. (Dev OTP: ${devOtp})`, `OTP aap ke email par bhej diya gaya hai. (Dev OTP: ${devOtp})`)
          : response.message || t('OTP sent to your email. Please check your inbox.', 'OTP aap ke email par bhej diya gaya hai. Inbox check karein.'),
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not send OTP.', 'OTP nahi bheja ja saka.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Forgot password', 'Password Bhool Gaye?')}
      copy={t('Enter your email to receive a 6-digit OTP code.', '6-digit OTP code hasil karne ke liye apna email likhein.')}>
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Email')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Button title={t('Send OTP', 'OTP Bhejein')} onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}
