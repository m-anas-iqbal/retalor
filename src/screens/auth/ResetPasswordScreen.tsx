import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {resetPasswordApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ResetPasswordScreen({navigate, initialParams}: AuthScreenProps) {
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
      setError('Please enter your email and 6-digit OTP.');
      return;
    }

    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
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
        message: 'Password updated! Please sign in with your new password.',
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Reset password" copy="Enter the 6-digit OTP sent to your email and set a new password.">
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <Field
        label="6-Digit OTP"
        value={otp}
        onChangeText={setOtp}
        placeholder="123456"
        keyboardType="number-pad"
        maxLength={6}
      />
      <View style={styles.passwordWrap}>
        <Field
          label="New Password"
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
        label="Confirm New Password"
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        placeholder="Re-enter new password"
        secureTextEntry={!showPassword}
      />
      <Button title="Reset Password" onPress={submit} loading={loading} />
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
