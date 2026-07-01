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
    setLoading(true);
    setError('');

    try {
      const response = await forgotPasswordApi(email);
      navigate('resetPassword', {
        email,
        otp: response.data?.otp ?? '',
        message: response.data?.otp ? `Testing OTP: ${response.data.otp}` : response.message,
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Forgot password" copy="Enter your email to generate a secure 6-digit OTP.">
      {error ? <Message type="error" text={error} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="owner@example.com" keyboardType="email-address" />
      <Button title="Send OTP" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}