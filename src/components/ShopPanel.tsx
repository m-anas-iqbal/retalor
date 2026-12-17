import React, {useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {updateShopApi} from '../api/shop';
import type {Shop, User} from '../types/api';
import {colors} from '../theme/theme';
import {useLang} from '../utils/i18n';
import {Button, Field, Message} from './FormControls';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  onUpdated: (shop: Shop) => void;
};

export function ShopPanel({token, user, shop, onUpdated}: Props) {
  const {t} = useLang();
  const currentShop = useMemo(() => user.shops?.find(item => item.id === shop?.id) || shop, [shop, user.shops]);
  const isOwner = currentShop?.pivot?.role === 'owner';

  const [name, setName] = useState(currentShop?.name || '');
  const [email, setEmail] = useState(currentShop?.email || '');
  const [phone, setPhone] = useState(currentShop?.phone || '');
  const [city, setCity] = useState(currentShop?.city || '');
  const [address, setAddress] = useState(currentShop?.address || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setName(currentShop?.name || '');
    setEmail(currentShop?.email || '');
    setPhone(currentShop?.phone || '');
    setCity(currentShop?.city || '');
    setAddress(currentShop?.address || '');
  }, [currentShop?.address, currentShop?.city, currentShop?.email, currentShop?.name, currentShop?.phone]);

  async function submit() {
    if (!currentShop || !isOwner) {
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await updateShopApi(token, currentShop.id, {
        name: name.trim(),
        slug: currentShop.slug || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        address: address.trim() || null,
      });
      onUpdated(response.data!.shop);
      setSuccess(t('Shop details saved.', 'Dukaan ki maloomat mehfooz ho gayi.', 'دکان کی معلومات محفوظ ہو گئیں۔'));
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Shop update failed.', 'Dukaan ki maloomat mehfooz nahi ho sakein.', 'دکان کی معلومات محفوظ نہیں ہو سکیں۔'));
    } finally {
      setLoading(false);
    }
  }

  if (!currentShop) {
    return null;
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>{t('Shop Details', 'Dukaan ki Maloomat', 'دکان کی معلومات')}</Text>
      <Text style={styles.copy}>
        {isOwner
          ? t('Update your shop name, phone, and address.', 'Apni dukaan ka naam, raabta number aur pata tabdeel karein.', 'اپنی دکان کا نام، فون اور پتہ تبدیل کریں۔')
          : t('View-only mode. Only the shop owner can edit shop details.', 'Sirf dekhne ki ijazat hai. Dukaan ka malik hi tabdeeli kar sakta hai.', 'صرف دیکھنے کی اجازت ہے۔ دکان کا مالک ہی تبدیلی کر سکتا ہے۔')}
      </Text>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}
      <Field label={t('Shop Name', 'Dukaan ka Naam', 'دکان کا نام')} value={name} onChangeText={setName} placeholder={t('City Mart', 'City Mart', 'سٹی مارٹ')} editable={isOwner} />
      <Field label={t('Phone', 'Raabta Number', 'فون نمبر')} value={phone} onChangeText={setPhone} placeholder="03001234567" keyboardType="phone-pad" editable={isOwner} />
      <Field label={t('City', 'Shehar', 'شہر')} value={city} onChangeText={setCity} placeholder={t('Lahore', 'Lahore', 'لاہور')} editable={isOwner} />
      <Field label={t('Address', 'Pata', 'پتہ')} value={address} onChangeText={setAddress} placeholder={t('Main Market', 'Bara Bazaar', 'مین مارکیٹ')} editable={isOwner} />
      <Field label={t('Email (Optional)', 'Barqi Pata (Ikhtiyari)', 'ای میل (اختیاری)')} value={email} onChangeText={setEmail} placeholder="shop@example.com" keyboardType="email-address" editable={isOwner} />
      {isOwner ? <Button title={t('Save Shop Details', 'Mehfooz Karein', 'معلومات محفوظ کریں')} onPress={submit} loading={loading} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  copy: {
    color: colors.muted,
    lineHeight: 19,
    marginBottom: 12,
  },
});
