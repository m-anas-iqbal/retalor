import React, {useState} from 'react';
import {resetPasswordApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ResetPasswordScreen({navigate, initialParams}: AuthScreenProps) {
  const [email, setEmail] = useState(initialParams?.email ?? '');
  const [otp, setOtp] = useState(initialParams?.otp ?? '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialParams?.message ?? '');

  async function submit() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await resetPasswordApi({
        email,
        otp,
        password,
        password_confirmation: passwordConfirmation,
      });
      navigate('login', {message: 'Password reset. Login with your new password.'});
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Reset password" copy="Enter your OTP and set a new password.">
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="owner@example.com" keyboardType="email-address" />
      <Field label="OTP" value={otp} onChangeText={setOtp} placeholder="123456" keyboardType="number-pad" maxLength={6} />
      <Field label="New password" value={password} onChangeText={setPassword} placeholder="new password" secureTextEntry />
      <Field label="Confirm password" value={passwordConfirmation} onChangeText={setPasswordConfirmation} placeholder="confirm password" secureTextEntry />
      <Button title="Reset Password" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}