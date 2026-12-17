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
      setError(t('Please enter your email address.', 'Barah-e-karam apna barqi pata likhein.', 'براہ کرم اپنا ای میل درج کریں۔'));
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
          ? t(`OTP sent to your email. (Dev OTP: ${devOtp})`, `Tasdeeqi code aap ke barqi pate par bhej diya gaya hai. (Code: ${devOtp})`, `او ٹی پی آپ کے ای میل پر بھیج دیا گیا ہے۔ (کوڈ: ${devOtp})`)
          : response.message || t('OTP sent to your email. Please check your inbox.', 'Tasdeeqi code bhej diya gaya hai. Barah-e-karam apna paigham box dekhein.', 'او ٹی پی آپ کے ای میل پر بھیج دیا گیا ہے۔ براہ کرم ان باکس چیک کریں۔'),
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not send OTP.', 'Tasdeeqi code nahi bheja ja saka.', 'او ٹی پی نہیں بھیجا جا سکا۔'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Forgot Password', 'Khufiya Lafz Bhool Gaye?', 'پاس ورڈ بھول گئے؟')}
      copy={t('Enter your email to receive a 6-digit verification code.', '6 hindson ka tasdeeqi code paane ke liye apna barqi pata likhein.', '6 ہندسوں کا تصدیقی کوڈ حاصل کرنے کے لیے اپنا ای میل درج کریں۔')}>
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Barqi Pata', 'ای میل')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Button title={t('Send Code', 'Code Bhejein', 'کوڈ بھیجیں')} onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} currentRoute="forgotPassword" />
    </AuthLayout>
  );
}
