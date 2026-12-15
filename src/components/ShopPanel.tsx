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
      setSuccess('Shop details saved.');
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
      <Text style={styles.title}>Shop Details</Text>
      <Text style={styles.copy}>
        {isOwner ? 'Update your shop name, phone, and address.' : 'View-only mode. Only the shop owner can edit shop details.'}
      </Text>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}
      <Field label="Shop Name" value={name} onChangeText={setName} placeholder="City Mart" editable={isOwner} />
      <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="03001234567" keyboardType="phone-pad" editable={isOwner} />
      <Field label="City" value={city} onChangeText={setCity} placeholder="Lahore" editable={isOwner} />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="Main Market" editable={isOwner} />
      <Field label="Email (Optional)" value={email} onChangeText={setEmail} placeholder="shop@example.com" keyboardType="email-address" editable={isOwner} />
      {isOwner ? <Button title="Save Shop Details" onPress={submit} loading={loading} /> : null}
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
