import React, {useState} from 'react';
import {forgotPasswordApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ForgotPasswordScreen({navigate}: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address.');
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
          ? `OTP sent to your email. (Dev OTP: ${devOtp})`
          : response.message || 'OTP sent to your email. Please check your inbox.',
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Forgot password" copy="Enter your email to receive a 6-digit OTP code.">
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Button title="Send OTP" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}
