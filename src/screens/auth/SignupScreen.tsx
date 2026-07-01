import React, {useState} from 'react';
import {signupApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function SignupScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setLoading(true);
    setError('');

    try {
      const response = await signupApi({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      onAuthenticated(response.data!.access_token, response.data!.user, response.data!.user.shops?.[0]);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Signup failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Create user account" copy="Create a Retalors user account for API access.">
      {error ? <Message type="error" text={error} /> : null}
      <Field label="Name" value={name} onChangeText={setName} placeholder="Shop User" />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="user@example.com" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="password" secureTextEntry />
      <Field label="Confirm password" value={passwordConfirmation} onChangeText={setPasswordConfirmation} placeholder="password" secureTextEntry />
      <Button title="Create Account" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}