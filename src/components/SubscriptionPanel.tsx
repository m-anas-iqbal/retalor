import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {shopSubscriptionApi, submitSubscriptionPaymentApi} from '../api/subscriptions';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {colors} from '../theme/theme';
import type {Plan, Shop, Subscription, UploadAsset} from '../types/api';
import {formatDisplayDate, formatPKR} from '../utils/format';

type Props = {
  token: string;
  shop: Shop;
};

function formatPlanDuration(plan?: Plan | null): string {
  if (!plan) {
    return '-';
  }

  if (plan.duration_label && plan.duration_label.trim()) {
    return plan.duration_label.trim();
  }

  const days = Number(plan.duration_days || 0);
  if (days === 7) return '7 Days';
  if (days === 30) return '1 Month';
  if (days === 60) return '2 Months';
  if (days === 90) return '3 Months';
  if (days === 365) return '1 Year';
  return `${days} Days`;
}

function isFreeTrialPlan(plan?: Plan | null): boolean {
  return Boolean(plan && (plan.is_trial || Number(plan.price || 0) <= 0));
}

export function SubscriptionPanel({token, shop}: Props) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [availablePlans, setAvailablePlans] = useState<Plan[]>([]);
  const [usedOneTimePlanIds, setUsedOneTimePlanIds] = useState<number[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'ibft'>('ibft');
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
      const nextSub = response.data?.subscription || null;
      const nextPlans = response.data?.available_plans || [];
      const nextUsedIds = response.data?.used_one_time_plan_ids || [];

      setSubscription(nextSub);
      setAvailablePlans(nextPlans);
      setUsedOneTimePlanIds(nextUsedIds);

      if (nextPlans.length > 0) {
        setSelectedPlanId(prev => {
          const prevPlan = nextPlans.find(plan => plan.id === prev);
          const prevEligible = prevPlan && !(prevPlan.is_one_time && nextUsedIds.includes(prevPlan.id));
          if (prevEligible) {
            return prevPlan.id;
          }

          const currentPlan = nextPlans.find(plan => plan.id === nextSub?.plan_id);
          const currentEligible = currentPlan && !(currentPlan.is_one_time && nextUsedIds.includes(currentPlan.id));
          if (currentEligible) {
            return currentPlan.id;
          }

          const firstEligible = nextPlans.find(plan => !(plan.is_one_time && nextUsedIds.includes(plan.id)));
          return firstEligible?.id ?? null;
        });
      }
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Subscription load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  const selectedPlan = useMemo(
    () => availablePlans.find(plan => plan.id === selectedPlanId) || subscription?.plan || null,
    [availablePlans, selectedPlanId, subscription?.plan],
  );

  const selectedPlanLocked = Boolean(
    selectedPlan && selectedPlan.is_one_time && usedOneTimePlanIds.includes(selectedPlan.id),
  );
  const selectedIsEligibleFreeTrial = isFreeTrialPlan(selectedPlan) && !selectedPlanLocked;

  async function pickScreenshot(source: 'camera' | 'gallery') {
    setError('');
    try {
      const options = {
        mediaType: 'photo' as const,
        selectionLimit: 1,
        maxWidth: 1280,
        maxHeight: 1280,
        quality: 0.7 as const,
      };
      const result = source === 'camera' ? await launchCamera(options) : await launchImageLibrary(options);

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        setError(result.errorMessage || 'Could not access camera or gallery.');
        return;
      }

      const asset = result.assets?.[0];

      if (!asset?.uri) {
        return;
      }

      setScreenshot({
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        fileName: asset.fileName || 'payment-proof.jpg',
      });
    } catch {
      setError('Could not open camera or gallery.');
    }
  }

  async function submitPayment() {
    if (!subscription && !selectedPlanId) {
      return;
    }

    if (selectedPlanLocked) {
      setError('This one-time plan has already been used. Please choose another plan.');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await submitSubscriptionPaymentApi(token, shop.id, {
        plan_id: selectedPlanId || undefined,
        ...(selectedIsEligibleFreeTrial
          ? {}
          : {
              payment_method: paymentMethod,
              reference_no: referenceNo.trim() || undefined,
              notes: notes.trim() || undefined,
              payment_screenshot: screenshot,
            }),
      });
      setSubscription(response.data?.subscription || subscription);
      setReferenceNo('');
      setNotes('');
      setScreenshot(undefined);
      setMessage(
        selectedIsEligibleFreeTrial
          ? 'Free trial activated immediately.'
          : 'Payment proof submitted for review.',
      );
      await loadSubscription();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Payment submit failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const latestPayment = subscription?.payments?.[0];
  const canRenewOrUpgrade = !subscription || subscription.status !== 'active';
  const isActiveOrTrial = subscription?.status === 'active' || subscription?.status === 'trial';

  return (
    <View style={styles.wrap}>
      {loading ? <LoadingOverlay text="Loading subscription" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.panel}>
        <View style={styles.rowBetween}>
          <View style={styles.planTitleWrap}>
            <Text style={styles.title}>Your Plan</Text>
            <Text style={styles.copy}>{subscription?.plan?.name || 'No plan assigned yet'}</Text>
            {subscription?.plan ? (
              <View style={styles.badgeRow}>
                <View style={styles.durationBadge}>
                  <Text style={styles.durationBadgeText}>{formatPlanDuration(subscription.plan)}</Text>
                </View>
                {isFreeTrialPlan(subscription.plan) ? (
                  <View style={styles.trialBadge}>
                    <Text style={styles.trialBadgeText}>Free Trial</Text>
                  </View>
                ) : null}
                {subscription.plan.is_one_time ? (
                  <View style={styles.oneTimeBadge}>
                    <Text style={styles.oneTimeBadgeText}>One-Time</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
          <View style={[styles.badge, isActiveOrTrial ? styles.activeBadge : styles.pendingBadge]}>
            <Text style={[styles.badgeText, isActiveOrTrial ? styles.activeText : styles.pendingText]}>
              {subscription ? subscription.status.toUpperCase() : 'PENDING'}
            </Text>
          </View>
        </View>

        {subscription ? (
          <>
            <View style={styles.summaryGrid}>
              <Info
                label="Price"
                value={Number(subscription.price || 0) <= 0 ? 'Free' : formatPKR(subscription.price)}
              />
              <Info label="Duration" value={formatPlanDuration(subscription.plan)} />
              <Info label="Start Date" value={formatDisplayDate(subscription.starts_at)} />
              <Info label="End Date" value={formatDisplayDate(subscription.ends_at)} />
            </View>

            {latestPayment ? (
              <View style={styles.latestCard}>
                <Text style={styles.latestTitle}>Latest Payment ({latestPayment.status})</Text>
                <Text style={styles.latestMeta}>
                  Method: {latestPayment.payment_method === 'ibft' ? 'Bank Transfer / Wallet' : 'Cash'}
                </Text>
                <Text style={styles.latestMeta}>Reference: {latestPayment.reference_no || '-'}</Text>
                {latestPayment.admin_note ? (
                  <Text style={styles.latestMeta}>Admin Note: {latestPayment.admin_note}</Text>
                ) : null}
              </View>
            ) : null}
          </>
        ) : (
          <Text style={styles.copy}>No subscription record found for this shop.</Text>
        )}
      </View>

      {canRenewOrUpgrade ? (
        <View style={styles.panel}>
          <Text style={styles.title}>
            {subscription?.status === 'trial' ? 'Upgrade or Renew Plan' : 'Pay & Activate Plan'}
          </Text>
          <Text style={styles.copy}>
            {selectedIsEligibleFreeTrial
              ? 'Activate your eligible free trial immediately with no payment required.'
              : 'Pick a plan and pay via Bank Transfer, JazzCash, EasyPaisa, or Cash.'}
          </Text>

          {availablePlans.length > 0 ? (
            <View style={styles.planSelector}>
              <Text style={styles.sectionLabel}>Choose a Plan</Text>
              {availablePlans.map(plan => {
                const alreadyUsed = Boolean(plan.is_one_time && usedOneTimePlanIds.includes(plan.id));
                const active = selectedPlanId === plan.id && !alreadyUsed;
                const freeTrial = isFreeTrialPlan(plan);
                const priceNum = Number(plan.price || 0);

                return (
                  <Pressable
                    key={plan.id}
                    disabled={alreadyUsed}
                    onPress={() => setSelectedPlanId(plan.id)}
                    style={[
                      styles.planCard,
                      active && styles.planCardActive,
                      alreadyUsed && styles.planCardDisabled,
                    ]}>
                    <View style={styles.rowBetween}>
                      <Text
                        style={[
                          styles.planCardName,
                          active && styles.planCardNameActive,
                          alreadyUsed && styles.planCardDisabledText,
                        ]}>
                        {plan.name}
                      </Text>
                      <Text
                        style={[
                          styles.planCardPrice,
                          active && styles.planCardPriceActive,
                          alreadyUsed && styles.planCardDisabledText,
                        ]}>
                        {priceNum <= 0 ? 'Free' : formatPKR(priceNum)}
                      </Text>
                    </View>
                    <Text style={[styles.planCardMeta, active && styles.planCardMetaActive]}>
                      {formatPlanDuration(plan)}
                    </Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.miniBadgeText,
                            active ? styles.miniBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {plan.max_shops} {plan.max_shops === 1 ? 'Shop' : 'Shops'}
                        </Text>
                      </View>
                      <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.miniBadgeText,
                            active ? styles.miniBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {plan.max_users} {plan.max_users === 1 ? 'User' : 'Users'}
                        </Text>
                      </View>
                      <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.miniBadgeText,
                            active ? styles.miniBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {(plan.max_investors ?? 0) > 0
                            ? `${plan.max_investors} ${plan.max_investors === 1 ? 'Investor' : 'Investors'}`
                            : 'No Investors'}
                        </Text>
                      </View>
                      {plan.allow_investor_view ? (
                        <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.trialBadge]}>
                          <Text
                            style={[
                              styles.miniBadgeText,
                              active ? styles.miniBadgeTextOnActive : styles.trialBadgeText,
                            ]}>
                            Investor View
                          </Text>
                        </View>
                      ) : null}
                      {freeTrial ? (
                        <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.trialBadge]}>
                          <Text
                            style={[
                              styles.miniBadgeText,
                              active ? styles.miniBadgeTextOnActive : styles.trialBadgeText,
                            ]}>
                            Free Trial
                          </Text>
                        </View>
                      ) : null}
                      {plan.is_one_time ? (
                        <View style={[styles.miniBadge, active ? styles.miniBadgeOnActive : styles.oneTimeBadge]}>
                          <Text
                            style={[
                              styles.miniBadgeText,
                              active ? styles.miniBadgeTextOnActive : styles.oneTimeBadgeText,
                            ]}>
                            One-Time
                          </Text>
                        </View>
                      ) : null}
                      {alreadyUsed ? (
                        <View style={styles.usedBadge}>
                          <Text style={styles.usedBadgeText}>Already Used</Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {selectedIsEligibleFreeTrial ? (
            <View style={styles.trialInfoBox}>
              <Text style={styles.trialInfoTitle}>Free Trial — Starts immediately, no payment needed</Text>
              <Text style={styles.trialInfoCopy}>
                Activates for {formatPlanDuration(selectedPlan)} right away without waiting for approval.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.methodGrid}>
                <OptionCard
                  label="Bank / Wallet"
                  detail="Bank Transfer, JazzCash or EasyPaisa"
                  active={paymentMethod === 'ibft'}
                  onPress={() => setPaymentMethod('ibft')}
                />
                <OptionCard
                  label="Cash"
                  detail="Pay in cash to Retalors agent"
                  active={paymentMethod === 'cash'}
                  onPress={() => setPaymentMethod('cash')}
                />
              </View>

              {paymentMethod === 'ibft' ? (
                <View style={styles.bankBox}>
                  <Text style={styles.bankTitle}>Payment Account Details</Text>
                  <Text style={styles.bankLine}>Account Title: Retalors Retail Technologies</Text>
                  <Text style={styles.bankLine}>Bank / IBAN: HBL · PK00 HABB 0000 1234 5678 9012</Text>
                  <Text style={styles.bankLine}>JazzCash / EasyPaisa: 0300-0000000</Text>
                  <Text style={styles.bankHint}>Send the plan amount and upload your screenshot below.</Text>
                </View>
              ) : null}

              <Field
                label="Transaction / Reference No. (Optional)"
                value={referenceNo}
                onChangeText={setReferenceNo}
                placeholder="e.g. TRX-12345"
              />
              <Field
                label="Note (Optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Sent from JazzCash / HBL"
              />

              {paymentMethod === 'ibft' ? (
                <View style={styles.uploadBox}>
                  <Text style={styles.uploadTitle}>Payment Screenshot</Text>
                  {screenshot?.uri ? (
                    <View style={styles.previewWrap}>
                      <Image source={{uri: screenshot.uri}} style={styles.previewImage} resizeMode="cover" />
                      <Text style={styles.uploadMeta} numberOfLines={1}>
                        {screenshot.fileName}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.uploadMeta}>No screenshot selected yet</Text>
                  )}
                  <View style={styles.photoBtnRow}>
                    <View style={styles.photoBtnCell}>
                      <Button title="Take Photo" onPress={() => pickScreenshot('camera')} variant="secondary" />
                    </View>
                    <View style={styles.photoBtnCell}>
                      <Button title="Gallery" onPress={() => pickScreenshot('gallery')} variant="secondary" />
                    </View>
                  </View>
                </View>
              ) : null}
            </>
          )}

          <Button
            title={selectedIsEligibleFreeTrial ? 'Start Free Trial' : 'Submit Payment Proof'}
            onPress={submitPayment}
            loading={submitting}
          />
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
    gap: 12,
    minHeight: 160,
  },
  panel: {
    borderRadius: 16,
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
  planTitleWrap: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  copy: {
    color: colors.muted,
    marginTop: 5,
    lineHeight: 19,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  durationBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  durationBadgeText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '800',
  },
  trialBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  trialBadgeText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  oneTimeBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  oneTimeBadgeText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  limitBadge: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  limitBadgeText: {
    color: colors.text,
  },
  usedBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  usedBadgeText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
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
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCard: {
    width: '48%',
    borderRadius: 12,
    padding: 11,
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
    textTransform: 'capitalize',
  },
  latestCard: {
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  latestTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 6,
    textTransform: 'capitalize',
  },
  latestMeta: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 4,
  },
  planSelector: {
    marginTop: 12,
    marginBottom: 12,
    gap: 8,
  },
  sectionLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  planCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  planCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  planCardDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
    opacity: 0.65,
  },
  planCardName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  planCardNameActive: {
    color: '#FFFFFF',
  },
  planCardPrice: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  planCardPriceActive: {
    color: '#FEF3C7',
  },
  planCardDisabledText: {
    color: colors.muted,
  },
  planCardMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  planCardMetaActive: {
    color: '#D1FAE5',
  },
  miniBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  miniBadgeOnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  miniBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  miniBadgeTextOnActive: {
    color: '#FFFFFF',
  },
  trialInfoBox: {
    borderRadius: 14,
    padding: 13,
    marginTop: 4,
    marginBottom: 14,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#86EFAC',
    gap: 4,
  },
  trialInfoTitle: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '900',
  },
  trialInfoCopy: {
    color: colors.primary,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
  },
  methodGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  optionCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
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
    fontSize: 15,
    fontWeight: '900',
  },
  optionLabelActive: {
    color: '#FFFFFF',
  },
  optionDetail: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  optionDetailActive: {
    color: '#D1FAE5',
  },
  bankBox: {
    borderRadius: 14,
    padding: 13,
    marginBottom: 14,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 4,
  },
  bankTitle: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 2,
  },
  bankLine: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  bankHint: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  uploadBox: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  uploadTitle: {
    color: colors.text,
    fontWeight: '900',
    marginBottom: 6,
  },
  previewWrap: {
    gap: 8,
    marginBottom: 10,
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  uploadMeta: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 8,
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoBtnCell: {
    flex: 1,
  },
});
