import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {signupApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function SignupScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setLoading(true);
    setError('');

    try {
      const response = await signupApi({
        name: name.trim(),
        email: email.trim(),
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
    <AuthLayout title="Create your account" copy="Create your Retalors account to manage your shop.">
      {error ? <Message type="error" text={error} /> : null}
      <Field label="Full Name" value={name} onChangeText={setName} placeholder="e.g. Muhammad Ahmed" />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
      <View style={styles.passwordWrap}>
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 8 characters"
          secureTextEntry={!showPassword}
        />
        <Pressable onPress={() => setShowPassword(prev => !prev)} style={styles.toggleBtn}>
          <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      <Field
        label="Confirm Password"
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        placeholder="Re-enter password"
        secureTextEntry={!showPassword}
      />
      <Button title="Create Account" onPress={submit} loading={loading} />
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
    right: 12,
    top: 38,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  toggleText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});
