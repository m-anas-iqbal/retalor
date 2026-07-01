import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {registerShopApi} from '../../api/auth';
import {listPlansApi} from '../../api/subscriptions';
import {Button, Field, Message} from '../../components/FormControls';
import type {Plan, UploadAsset} from '../../types/api';
import type {AuthScreenProps} from '../../types/navigation';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

export function ShopRegistrationScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'ibft'>('cash');
  const [screenshot, setScreenshot] = useState<UploadAsset | undefined>();

  const [shopName, setShopName] = useState('');
  const [shopSlug, setShopSlug] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopCity, setShopCity] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    setPlansLoading(true);
    setError('');

    try {
      const response = await listPlansApi();
      const nextPlans = response.data?.plans || [];
      setPlans(nextPlans);
      setSelectedPlanId(nextPlans[0]?.id || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Plans load failed.');
    } finally {
      setPlansLoading(false);
    }
  }

  async function pickScreenshot() {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
    });

    const asset = result.assets?.[0];

    if (!asset?.uri) {
      return;
    }

    setScreenshot({
      uri: asset.uri,
      type: asset.type || 'image/jpeg',
      fileName: asset.fileName || 'ibft-proof.jpg',
    });
  }

  async function submit() {
    if (!selectedPlanId) {
      setError('Select a plan first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await registerShopApi({
        shop: {
          name: shopName,
          slug: shopSlug || undefined,
          phone: shopPhone || undefined,
          city: shopCity || undefined,
          address: shopAddress || undefined,
        },
        owner: {
          name: ownerName,
          email: ownerEmail,
          password,
          password_confirmation: passwordConfirmation,
        },
        plan_id: selectedPlanId,
        payment_method: paymentMethod,
        payment_reference: paymentReference || undefined,
        payment_notes: paymentNotes || undefined,
        payment_screenshot: screenshot,
      });
      onAuthenticated(response.data!.access_token, response.data!.owner, response.data!.shop);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Shop registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Register your shop" copy="Create a shop, choose a subscription plan, and submit payment in one flow.">
      {error ? <Message type="error" text={error} /> : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Choose Plan</Text>
        <Text style={styles.sectionCopy}>Cash stays pending until admin activates. IBFT can be approved or rejected after screenshot review.</Text>
        {plansLoading ? (
          <Text style={styles.muted}>Loading plans...</Text>
        ) : (
          plans.map(plan => (
            <Pressable
              key={plan.id}
              onPress={() => setSelectedPlanId(plan.id)}
              style={[styles.planCard, selectedPlanId === plan.id && styles.planCardActive]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.planTitle, selectedPlanId === plan.id && styles.planTitleActive]}>{plan.name}</Text>
                <Text style={[styles.planPrice, selectedPlanId === plan.id && styles.planTitleActive]}>PKR {plan.price}</Text>
              </View>
              <Text style={[styles.planMeta, selectedPlanId === plan.id && styles.planMetaActive]}>
                {plan.duration_days} days · {plan.max_shops} shops · {plan.max_users} users
              </Text>
              {plan.description ? (
                <Text style={[styles.planMeta, selectedPlanId === plan.id && styles.planMetaActive]}>{plan.description}</Text>
              ) : null}
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.methodGrid}>
          <Pressable onPress={() => setPaymentMethod('cash')} style={[styles.methodCard, paymentMethod === 'cash' && styles.methodCardActive]}>
            <Text style={[styles.methodTitle, paymentMethod === 'cash' && styles.methodTitleActive]}>Cash</Text>
            <Text style={[styles.methodMeta, paymentMethod === 'cash' && styles.methodMetaActive]}>Admin manually activates your plan.</Text>
          </Pressable>
          <Pressable onPress={() => setPaymentMethod('ibft')} style={[styles.methodCard, paymentMethod === 'ibft' && styles.methodCardActive]}>
            <Text style={[styles.methodTitle, paymentMethod === 'ibft' && styles.methodTitleActive]}>IBFT</Text>
            <Text style={[styles.methodMeta, paymentMethod === 'ibft' && styles.methodMetaActive]}>Upload bank transfer screenshot for review.</Text>
          </Pressable>
        </View>
        <Field label="Payment reference" value={paymentReference} onChangeText={setPaymentReference} placeholder="TRX-12345" />
        <Field label="Payment note" value={paymentNotes} onChangeText={setPaymentNotes} placeholder="Sent from Meezan bank" />
        {paymentMethod === 'ibft' ? (
          <View style={styles.uploadBox}>
            <Text style={styles.uploadTitle}>IBFT Screenshot</Text>
            <Text style={styles.uploadMeta}>{screenshot?.fileName || 'No screenshot selected'}</Text>
            <Button title="Choose Screenshot" onPress={pickScreenshot} variant="secondary" />
          </View>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Shop Details</Text>
        <Field label="Shop name" value={shopName} onChangeText={setShopName} placeholder="City Mart" />
        <Field label="Shop slug" value={shopSlug} onChangeText={setShopSlug} placeholder="city-mart" />
        <Field label="Shop phone" value={shopPhone} onChangeText={setShopPhone} placeholder="03001234567" keyboardType="phone-pad" />
        <Field label="City" value={shopCity} onChangeText={setShopCity} placeholder="Lahore" />
        <Field label="Address" value={shopAddress} onChangeText={setShopAddress} placeholder="Main Market" />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Owner Account</Text>
        <Field label="Owner name" value={ownerName} onChangeText={setOwnerName} placeholder="Shop Owner" />
        <Field label="Owner email" value={ownerEmail} onChangeText={setOwnerEmail} placeholder="owner@example.com" keyboardType="email-address" />
        <Field label="Password" value={password} onChangeText={setPassword} placeholder="password" secureTextEntry />
        <Field label="Confirm password" value={passwordConfirmation} onChangeText={setPasswordConfirmation} placeholder="password" secureTextEntry />
      </View>

      <Button title="Register Shop" onPress={submit} loading={loading} />
      <AuthLinks navigate={navigate} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  sectionCopy: {
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 12,
  },
  muted: {
    color: '#64748B',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  planCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE3DC',
  },
  planCardActive: {
    backgroundColor: '#064E3B',
    borderColor: '#064E3B',
  },
  planTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '900',
  },
  planTitleActive: {
    color: '#FFFFFF',
  },
  planPrice: {
    color: '#047857',
    fontWeight: '900',
  },
  planMeta: {
    color: '#64748B',
    lineHeight: 19,
    marginTop: 6,
  },
  planMetaActive: {
    color: '#D1FAE5',
  },
  methodGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  methodCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE3DC',
  },
  methodCardActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#047857',
  },
  methodTitle: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '900',
  },
  methodTitleActive: {
    color: '#047857',
  },
  methodMeta: {
    color: '#64748B',
    lineHeight: 19,
    marginTop: 6,
  },
  methodMetaActive: {
    color: '#065F46',
  },
  uploadBox: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#DCE3DC',
    marginBottom: 14,
  },
  uploadTitle: {
    color: '#111827',
    fontWeight: '900',
    marginBottom: 4,
  },
  uploadMeta: {
    color: '#64748B',
    marginBottom: 12,
  },
});