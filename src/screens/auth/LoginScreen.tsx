import React, {useState} from 'react';
import {loginApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function LoginScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setLoading(true);
    setError('');

    try {
      const response = await loginApi(email, password);
      onAuthenticated(response.data!.access_token, response.data!.user, response.data!.user.shops?.[0]);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Login to Retalors" copy="Access your shop account and manage retail operations.">
      {error ? <Message type="error" text={error} /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="owner@example.com" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="password" secureTextEntry />
      <Button title="Login" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}