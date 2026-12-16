import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {loginApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function LoginScreen({navigate, initialParams, onAuthenticated}: AuthScreenProps) {
  const [email, setEmail] = useState(initialParams?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialParams?.message ?? '');

  async function submit() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await loginApi(email.trim().toLowerCase(), password);
      onAuthenticated(response.data!.access_token, response.data!.user, response.data!.user.shops?.[0]);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Welcome back" copy="Sign in to open your shop hisaab, sales, and stock.">
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <View style={styles.passwordWrap}>
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter your password"
          secureTextEntry={!showPassword}
        />
        <Pressable
          onPress={() => setShowPassword(prev => !prev)}
          style={styles.toggleBtn}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
          <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      <Button title="Sign In" onPress={submit} loading={loading} />
      {__DEV__ ? (
        <Button
          title="Fill Demo Owner (demo-owner@retalors.test)"
          variant="secondary"
          onPress={() => {
            setEmail('demo-owner@retalors.test');
            setPassword('password');
            setError('');
            setSuccess('');
          }}
        />
      ) : null}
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
