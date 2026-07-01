import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {shopSubscriptionApi, submitSubscriptionPaymentApi} from '../api/subscriptions';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {colors} from '../theme/theme';
import type {Shop, Subscription, UploadAsset} from '../types/api';

type Props = {
  token: string;
  shop: Shop;
};

export function SubscriptionPanel({token, shop}: Props) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'ibft'>('cash');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [screenshot, setScreenshot] = useState<UploadAsset | undefined>();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await shopSubscriptionApi(token, shop.id);
      setSubscription(response.data?.subscription || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Subscription load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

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
      fileName: asset.fileName || 'payment-proof.jpg',
    });
  }

  async function submitPayment() {
    if (!subscription) {
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await submitSubscriptionPaymentApi(token, shop.id, {
        payment_method: paymentMethod,
        reference_no: referenceNo || undefined,
        notes: notes || undefined,
        payment_screenshot: screenshot,
      });
      setSubscription(response.data?.subscription || subscription);
      setReferenceNo('');
      setNotes('');
      setScreenshot(undefined);
      setMessage('Payment request submitted for review.');
      await loadSubscription();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Payment submit failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const latestPayment = subscription?.payments?.[0];
  const canResubmit = subscription && subscription.status !== 'active';

  return (
    <View style={styles.wrap}>
      {loading ? <LoadingOverlay text="Loading subscription" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.panel}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.title}>Subscription</Text>
            <Text style={styles.copy}>{subscription?.plan?.name || 'No plan assigned yet'}</Text>
          </View>
          <View style={[styles.badge, subscription?.status === 'active' ? styles.activeBadge : styles.pendingBadge]}>
            <Text style={[styles.badgeText, subscription?.status === 'active' ? styles.activeText : styles.pendingText]}>
              {subscription ? subscription.status.toUpperCase() : 'PENDING'}
            </Text>
          </View>
        </View>

        {subscription ? (
          <>
            <View style={styles.summaryGrid}>
              <Info label="Price" value={`PKR ${subscription.price}`} />
              <Info label="Start" value={subscription.starts_at || '-'} />
              <Info label="End" value={subscription.ends_at || '-'} />
              <Info label="Latest Payment" value={latestPayment?.status || '-'} />
            </View>

            {latestPayment ? (
              <View style={styles.latestCard}>
                <Text style={styles.latestTitle}>Latest Payment</Text>
                <Text style={styles.latestMeta}>Method: {latestPayment.payment_method.toUpperCase()}</Text>
                <Text style={styles.latestMeta}>Reference: {latestPayment.reference_no || '-'}</Text>
                <Text style={styles.latestMeta}>Admin Note: {latestPayment.admin_note || '-'}</Text>
              </View>
            ) : null}
          </>
        ) : (
          <Text style={styles.copy}>No subscription record found for this shop.</Text>
        )}
      </View>

      {canResubmit ? (
        <View style={styles.panel}>
          <Text style={styles.title}>Submit Payment</Text>
          <Text style={styles.copy}>Cash payments stay pending until admin activates the plan. IBFT payments can be approved or rejected after screenshot review.</Text>

          <View style={styles.methodGrid}>
            <OptionCard
              label="Cash"
              detail="Admin activates manually"
              active={paymentMethod === 'cash'}
              onPress={() => setPaymentMethod('cash')}
            />
            <OptionCard
              label="IBFT"
              detail="Upload bank transfer proof"
              active={paymentMethod === 'ibft'}
              onPress={() => setPaymentMethod('ibft')}
            />
          </View>

          <Field label="Reference number" value={referenceNo} onChangeText={setReferenceNo} placeholder="TRX-12345" />
          <Field label="Note" value={notes} onChangeText={setNotes} placeholder="Payment sent from HBL account" />

          {paymentMethod === 'ibft' ? (
            <View style={styles.uploadBox}>
              <Text style={styles.uploadTitle}>IBFT Screenshot</Text>
              <Text style={styles.uploadMeta}>{screenshot?.fileName || 'No screenshot selected yet'}</Text>
              <Button title="Choose Screenshot" onPress={pickScreenshot} variant="secondary" />
            </View>
          ) : null}

          <Button title="Submit Payment" onPress={submitPayment} loading={submitting} />
        </View>
      ) : null}
    </View>
  );
}

function OptionCard({
  label,
  detail,
  active,
  onPress,
}: {
  label: string;
  detail: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.optionCard, active && styles.optionCardActive]}>
      <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{label}</Text>
      <Text style={[styles.optionDetail, active && styles.optionDetailActive]}>{detail}</Text>
    </Pressable>
  );
}

function Info({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.infoCard}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    gap: 14,
    minHeight: 160,
  },
  panel: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  copy: {
    color: colors.muted,
    marginTop: 6,
    lineHeight: 20,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
  activeBadge: {
    backgroundColor: colors.successSoft,
    borderColor: '#A7F3D0',
  },
  pendingBadge: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  activeText: {
    color: colors.primary,
  },
  pendingText: {
    color: '#C2410C',
  },
  summaryGrid: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCard: {
    width: '48%',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  infoValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4,
  },
  latestCard: {
    marginTop: 14,
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  latestTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 8,
  },
  latestMeta: {
    color: colors.muted,
    marginBottom: 6,
  },
  methodGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginBottom: 14,
  },
  optionCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionCardActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  optionLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  optionLabelActive: {
    color: '#FFFFFF',
  },
  optionDetail: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  optionDetailActive: {
    color: '#D1FAE5',
  },
  uploadBox: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  uploadTitle: {
    color: colors.text,
    fontWeight: '900',
    marginBottom: 4,
  },
  uploadMeta: {
    color: colors.muted,
    marginBottom: 12,
  },
});