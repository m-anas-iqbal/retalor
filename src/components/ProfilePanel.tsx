import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {updateProfileApi} from '../api/auth';
import type {User} from '../types/api';
import {colors} from '../theme/theme';
import {useLang} from '../utils/i18n';
import {Button, Field, Message} from './FormControls';

type Props = {
  token: string;
  user: User;
  onUpdated: (user: User) => void;
};

export function ProfilePanel({token, user, onUpdated}: Props) {
  const {t} = useLang();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
  }, [user.email, user.name]);

  async function submit() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await updateProfileApi(token, {name, email});
      onUpdated(response.data!.user);
      setSuccess(t('Profile updated.', 'Maloomat mehfooz ho gayi.', 'پروفائل محفوظ ہو گئی۔'));
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Profile update failed.', 'Maloomat mehfooz nahi ho sakein.', 'پروفائل محفوظ نہیں ہو سکی۔'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{t('Profile Edit', 'Mera Khata', 'میرا اکاؤنٹ')}</Text>
      <Text style={styles.copy}>{t('Update your name and email.', 'Apna naam aur barqi pata tabdeel karein.', 'اپنا نام اور ای میل تبدیل کریں۔')}</Text>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}
      <Field label={t('Name', 'Naam', 'نام')} value={name} onChangeText={setName} placeholder={t('Your name', 'Aap ka naam', 'آپ کا نام')} />
      <Field label={t('Email', 'Barqi Pata', 'ای میل')} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
      <Button title={t('Save Profile', 'Mehfooz Karein', 'محفوظ کریں')} onPress={submit} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 16,
    padding: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
  },
  copy: {
    color: colors.muted,
    lineHeight: 20,
    marginBottom: 12,
  },
});
