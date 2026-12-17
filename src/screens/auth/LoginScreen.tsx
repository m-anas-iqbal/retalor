import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {loginApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {useLang} from '../../utils/i18n';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function LoginScreen({navigate, initialParams, onAuthenticated}: AuthScreenProps) {
  const {t} = useLang();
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
      setError(exception instanceof Error ? exception.message : t('Login failed.', 'Dakhila nakaam raha.', 'لاگ ان ناکام رہا۔'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Welcome back', 'Khush Aamdeed', 'خوش آمدید')}
      copy={t('Sign in to manage your shop accounts, sales, and inventory.', 'Apni dukaan ka hisaab, bikri aur maal dekhne ke liye dakhil hon.', 'اپنی دکان کا حساب، فروخت اور اسٹاک دیکھنے کے لیے لاگ ان کریں۔')}>
      {success ? <Message type="success" text={success} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      <Field
        label={t('Email', 'Barqi Pata', 'ای میل')}
        value={email}
        onChangeText={setEmail}
        placeholder="owner@example.com"
        keyboardType="email-address"
      />
      <View style={styles.passwordWrap}>
        <Field
          label={t('Password', 'Khufiya Lafz', 'پاس ورڈ')}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Enter your password', 'Apna khufiya lafz likhein', 'اپنا پاس ورڈ درج کریں')}
          secureTextEntry={!showPassword}
        />
        <Pressable
          onPress={() => setShowPassword(prev => !prev)}
          style={styles.toggleBtn}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
          <Text style={styles.toggleText}>{showPassword ? t('Hide', 'Chhupayein', 'چھپائیں') : t('Show', 'Dikhayein', 'دکھائیں')}</Text>
        </Pressable>
      </View>
      <Button title={t('Sign In', 'Dakhil Hon', 'لاگ ان کریں')} onPress={submit} loading={loading} />
      {__DEV__ ? (
        <Button
          title={t('Fill Demo Owner (demo-owner@retalors.test)', 'Namoona Malik Bharein (demo-owner@retalors.test)', 'ڈیمو مالک بھریں (demo-owner@retalors.test)')}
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
