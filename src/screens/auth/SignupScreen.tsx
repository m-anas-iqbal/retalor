import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {signupApi} from '../../api/auth';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {AuthScreenProps} from '../../types/navigation';
import {useLang} from '../../utils/i18n';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function SignupScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const {t} = useLang();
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
      setError(exception instanceof Error ? exception.message : t('Signup failed.', 'Khata nahi ban saka.', 'اکاؤنٹ نہیں بن سکا۔'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t('Create your account', 'Naya Khata Banayein', 'اکاؤنٹ بنائیں')}
      copy={t('Create your Retalors account to manage your shop.', 'Apni dukaan ka nizam chalane ke liye apna khata banayein.', 'اپنی دکان کا انتظام کرنے کے لیے ریٹیلرز اکاؤنٹ بنائیں۔')}>
      {error ? <Message type="error" text={error} /> : null}
      <Field label={t('Full Name', 'Poora Naam', 'پورا نام')} value={name} onChangeText={setName} placeholder={t('e.g. Muhammad Ahmed', 'Maslan Muhammad Ahmed', 'مثلاً محمد احمد')} />
      <Field label={t('Email', 'Barqi Pata', 'ای میل')} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
      <View style={styles.passwordWrap}>
        <Field
          label={t('Password', 'Khufiya Lafz', 'پاس ورڈ')}
          value={password}
          onChangeText={setPassword}
          placeholder={t('Minimum 8 characters', 'Kam az kam 8 huroof', 'کم از کم 8 حروف')}
          secureTextEntry={!showPassword}
        />
        <Pressable onPress={() => setShowPassword(prev => !prev)} style={styles.toggleBtn}>
          <Text style={styles.toggleText}>{showPassword ? t('Hide', 'Chhupayein', 'چھپائیں') : t('Show', 'Dikhayein', 'دکھائیں')}</Text>
        </Pressable>
      </View>
      <Field
        label={t('Confirm Password', 'Khufiya Lafz Dobara Likhein', 'پاس ورڈ کی تصدیق کریں')}
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        placeholder={t('Re-enter password', 'Khufiya lafz dobara likhein', 'پاس ورڈ دوبارہ درج کریں')}
        secureTextEntry={!showPassword}
      />
      <Button title={t('Create Account', 'Khata Banayein', 'اکاؤنٹ بنائیں')} onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} currentRoute="signup" />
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
