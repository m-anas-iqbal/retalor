import React, {useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {updateShopApi} from '../api/shop';
import type {Shop, User} from '../types/api';
import {colors} from '../theme/theme';
import {Button, Field, Message} from './FormControls';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  onUpdated: (shop: Shop) => void;
};

export function ShopPanel({token, user, shop, onUpdated}: Props) {
  const currentShop = useMemo(() => user.shops?.find(item => item.id === shop?.id) || shop, [shop, user.shops]);
  const isOwner = currentShop?.pivot?.role === 'owner';

  const [name, setName] = useState(currentShop?.name || '');
  const [slug, setSlug] = useState(currentShop?.slug || '');
  const [email, setEmail] = useState(currentShop?.email || '');
  const [phone, setPhone] = useState(currentShop?.phone || '');
  const [city, setCity] = useState(currentShop?.city || '');
  const [address, setAddress] = useState(currentShop?.address || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setName(currentShop?.name || '');
    setSlug(currentShop?.slug || '');
    setEmail(currentShop?.email || '');
    setPhone(currentShop?.phone || '');
    setCity(currentShop?.city || '');
    setAddress(currentShop?.address || '');
  }, [currentShop?.address, currentShop?.city, currentShop?.email, currentShop?.name, currentShop?.phone, currentShop?.slug]);

  async function submit() {
    if (!currentShop) {
      setError('No shop selected.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await updateShopApi(token, currentShop.id, {
        name,
        slug: slug || null,
        email: email || null,
        phone: phone || null,
        city: city || null,
        address: address || null,
      });
      onUpdated(response.data!.shop);
      setSuccess('Shop updated.');
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Shop update failed.');
    } finally {
      setLoading(false);
    }
  }

  if (!currentShop) {
    return null;
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Shop Edit</Text>
      <Text style={styles.copy}>{isOwner ? 'Update the active shop details.' : 'Only the shop owner can edit shop details.'}</Text>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}
      <Field label="Shop name" value={name} onChangeText={setName} placeholder="City Mart" />
      <Field label="Slug" value={slug} onChangeText={setSlug} placeholder="city-mart" />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="shop@example.com" keyboardType="email-address" />
      <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="03001234567" keyboardType="phone-pad" />
      <Field label="City" value={city} onChangeText={setCity} placeholder="Lahore" />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="Main Market" />
      <Button title="Save shop" onPress={submit} loading={loading} />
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
