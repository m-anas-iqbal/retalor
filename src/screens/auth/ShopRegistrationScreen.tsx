import React, {useEffect, useMemo, useState} from 'react';
import {Image, Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {registerShopApi} from '../../api/auth';
import {listShopTypesApi} from '../../api/shop';
import {listPlansApi} from '../../api/subscriptions';
import {Button, Field, Message} from '../../components/FormControls';
import {colors} from '../../theme/theme';
import type {Plan, ShopType, UploadAsset} from '../../types/api';
import type {AuthScreenProps} from '../../types/navigation';
import {useLang} from '../../utils/i18n';
import {AuthLayout} from './AuthLayout';
import {AuthLinks} from './AuthLinks';

function makeSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatPlanDuration(plan: Plan): string {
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

export function ShopRegistrationScreen({navigate, onAuthenticated}: AuthScreenProps) {
  const {t} = useLang();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const steps = useMemo(
    () =>
      [
        {num: 1, title: t('Shop Details', 'Dukaan ki Tafseel', 'دکان کی تفصیل')},
        {num: 2, title: t('Your Account', 'Aap ka Khata', 'آپ کا اکاؤنٹ')},
        {num: 3, title: t('Plan & Pay', 'Plan aur Adayegi', 'پلان اور ادائیگی')},
      ] as const,
    [t],
  );
  const [plans, setPlans] = useState<Plan[]>([]);
  const [shopTypes, setShopTypes] = useState<ShopType[]>([]);
  const [selectedShopTypeId, setSelectedShopTypeId] = useState<number | null>(null);
  const [importStarterCatalog, setImportStarterCatalog] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'ibft'>('ibft');
  const [screenshot, setScreenshot] = useState<UploadAsset | undefined>();

  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopCity, setShopCity] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [plansLoading, setPlansLoading] = useState(true);
  const [error, setError] = useState('');

  const selectedPlan = useMemo(
    () => plans.find(plan => plan.id === selectedPlanId) || null,
    [plans, selectedPlanId],
  );
  const selectedIsFreeTrial = isFreeTrialPlan(selectedPlan);

  useEffect(() => {
    loadPlans();
    loadShopTypes();
  }, []);

  async function loadShopTypes() {
    try {
      const response = await listShopTypesApi();
      const nextTypes = response.data?.shop_types || [];
      setShopTypes(nextTypes);
    } catch {
      // Optional during onboarding
    }
  }

  async function loadPlans() {
    setPlansLoading(true);
    setError('');

    try {
      const response = await listPlansApi();
      const nextPlans = response.data?.plans || [];
      setPlans(nextPlans);
      setSelectedPlanId(nextPlans[0]?.id || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load plans.');
    } finally {
      setPlansLoading(false);
    }
  }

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
        setError(result.errorMessage || t('Could not access camera or gallery.', 'Tasveer khinchne ya muntakhib karne mein masla aaya.', 'کیمرہ یا گیلری تک رسائی ممکن نہیں ہو سکی۔'));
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
      setError(t('Could not open camera or gallery.', 'Tasveer ka zaria nahi khul saka.', 'کیمرہ یا گیلری نہیں کھل سکی۔'));
    }
  }

  function goNext() {
    setError('');
    if (step === 1) {
      if (!shopName.trim()) {
        setError(t('Please enter your shop name.', 'Barah-e-karam apni dukaan ka naam likhein.', 'براہ کرم اپنی دکان کا نام درج کریں۔'));
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!ownerName.trim() || !ownerEmail.trim() || !password) {
        setError(t('Please enter your name, email, and password.', 'Barah-e-karam apna naam, barqi pata aur khufiya lafz likhein.', 'براہ کرم اپنا نام، ای میل اور پاس ورڈ درج کریں۔'));
        return;
      }
      if (password !== passwordConfirmation) {
        setError(t('Passwords do not match.', 'Dono khufiya alfaaz aik jaise nahi hain.', 'دونوں پاس ورڈ ایک جیسے نہیں ہیں۔'));
        return;
      }
      setStep(3);
    }
  }

  async function submit() {
    if (!selectedPlanId) {
      setError(t('Please choose a subscription plan.', 'Barah-e-karam koi plan chunein.', 'براہ کرم کوئی پلان منتخب کریں۔'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const autoSlug = makeSlug(shopName);
      const response = await registerShopApi({
        shop: {
          name: shopName.trim(),
          slug: autoSlug || undefined,
          phone: shopPhone.trim() || undefined,
          city: shopCity.trim() || undefined,
          address: shopAddress.trim() || undefined,
        },
        owner: {
          name: ownerName.trim(),
          email: ownerEmail.trim(),
          password,
          password_confirmation: passwordConfirmation,
        },
        plan_id: selectedPlanId,
        shop_type_id: selectedShopTypeId || undefined,
        import_starter_catalog: selectedShopTypeId ? importStarterCatalog : undefined,
        ...(selectedIsFreeTrial
          ? {}
          : {
              payment_method: paymentMethod,
              payment_reference: paymentReference.trim() || undefined,
              payment_notes: paymentNotes.trim() || undefined,
              payment_screenshot: screenshot,
            }),
      });
      onAuthenticated(response.data!.access_token, response.data!.owner, response.data!.shop);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Shop registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow={t(`Step ${step} of 3`, `Marhala ${step} az 3`, `مرحلہ ${step} از 3`)}
      title={
        step === 1
          ? t('Your Shop Details', 'Dukaan ki Tafseelat', 'دکان کی تفصیلات')
          : step === 2
          ? t('Create Owner Login', 'Malik ka Khata Banayein', 'مالک کا اکاؤنٹ بنائیں')
          : selectedIsFreeTrial
          ? t('Choose Your Plan', 'Apna Plan Chunein', 'اپنا پلان منتخب کریں')
          : t('Choose Plan & Pay', 'Plan aur Adayegi', 'پلان اور ادائیگی')
      }
      copy={
        step === 1
          ? t('Tell us your shop name and location.', 'Apni dukaan ka naam aur pata likhein.', 'اپنی دکان کا نام اور پتہ درج کریں۔')
          : step === 2
          ? t('Set up your login so you can access your shop anytime.', 'Apna khata banayein taake kisi bhi waqt dukaan ka hisaab dekh sakein.', 'اپنا لاگ ان بنائیں تاکہ آپ کسی بھی وقت دکان کا حساب دیکھ سکیں۔')
          : selectedIsFreeTrial
          ? t('Start with a free trial right away — no payment proof required.', 'Foran muft aazmaish shuru karein — kisi adayegi ki zaroorat nahi.', 'فوراً مفت آزمائشی مدت شروع کریں — کسی ادائیگی کی ضرورت نہیں۔')
          : t('Pick a plan and submit your payment proof.', 'Plan chunein aur adayegi ki raseed bhejein.', 'پلان منتخب کریں اور ادائیگی کی رسید اپ لوڈ کریں۔')
      }>
      <View style={styles.stepBar}>
        {steps.map(item => {
          const active = item.num === step;
          const done = item.num < step;
          return (
            <View key={item.num} style={[styles.stepItem, (active || done) && styles.stepItemActive]}>
              <Text style={[styles.stepNum, (active || done) && styles.stepNumActive]}>
                {done ? '✓' : item.num}
              </Text>
              <Text style={[styles.stepLabel, active && styles.stepLabelActive]} numberOfLines={1}>
                {item.title}
              </Text>
            </View>
          );
        })}
      </View>

      {error ? <Message type="error" text={error} /> : null}

      {step === 1 ? (
        <View>
          <Field label={t('Shop Name', 'Dukaan ka Naam', 'دکان کا نام')} value={shopName} onChangeText={setShopName} placeholder={t('e.g. City Mart', 'Maslan City Mart', 'مثلاً سٹی مارٹ')} />
          <Field
            label={t('Phone Number', 'Raabta Number', 'فون نمبر')}
            value={shopPhone}
            onChangeText={setShopPhone}
            placeholder="03001234567"
            keyboardType="phone-pad"
          />
          <Field label={t('City', 'Shehar', 'شہر')} value={shopCity} onChangeText={setShopCity} placeholder={t('e.g. Lahore', 'Maslan Lahore', 'مثلاً لاہور')} />
          <Field
            label={t('Shop Address (Optional)', 'Dukaan ka Pata (Ikhtiyari)', 'دکان کا پتہ (اختیاری)')}
            value={shopAddress}
            onChangeText={setShopAddress}
            placeholder={t('Main Market', 'Bara Bazaar', 'مین مارکیٹ')}
          />
          {shopTypes.length > 0 ? (
            <View style={styles.shopTypeBlock}>
              <Text style={styles.sectionTitle}>{t('Shop Type (Optional)', 'Dukaan ki Qisam (Ikhtiyari)', 'دکان کی قسم (اختیاری)')}</Text>
              <View style={styles.typeChips}>
                {shopTypes.map(type => {
                  const selected = selectedShopTypeId === type.id;
                  return (
                    <Pressable
                      key={type.id}
                      onPress={() => setSelectedShopTypeId(selected ? null : type.id)}
                      style={[styles.typeChip, selected && styles.typeChipActive]}>
                      <Text style={[styles.typeChipText, selected && styles.typeChipTextActive]}>
                        {type.name}
                        {typeof type.global_products_count === 'number'
                          ? ` (${type.global_products_count})`
                          : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {selectedShopTypeId ? (
                <View style={styles.switchRow}>
                  <View style={styles.switchTextWrap}>
                    <Text style={styles.switchLabel}>{t('Import starter items automatically', 'Bana banaya saman khud shaamil karein', 'بنے بنائے آئٹمز خود شامل کریں')}</Text>
                    <Text style={styles.switchHint}>{t('Adds ready-made categories & products with 0 stock.', 'Sifar maal ke sath tayyar qismein aur saman shaamil honge.', 'صفر اسٹاک کے ساتھ تیار زمرے اور مصنوعات شامل ہوں گی۔')}</Text>
                  </View>
                  <Switch
                    value={importStarterCatalog}
                    onValueChange={setImportStarterCatalog}
                    trackColor={{false: '#CBD5E1', true: '#86EFAC'}}
                    thumbColor={importStarterCatalog ? colors.primary : '#F8FAFC'}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
          <Button title={t('Next: Your Account', 'Agla: Aap ka Khata', 'اگلا: آپ کا اکاؤنٹ')} onPress={goNext} />
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <Field label={t('Your Full Name', 'Aap ka Poora Naam', 'آپ کا پورا نام')} value={ownerName} onChangeText={setOwnerName} placeholder={t('e.g. Ali Raza', 'Maslan Ali Raza', 'مثلاً علی رضا')} />
          <Field
            label={t('Email Address', 'Barqi Pata', 'ای میل پتہ')}
            value={ownerEmail}
            onChangeText={setOwnerEmail}
            placeholder="owner@example.com"
            keyboardType="email-address"
          />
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
          <View style={styles.navRow}>
            <View style={styles.navCell}>
              <Button title={t('Back', 'Wapas', 'واپس')} onPress={() => setStep(1)} variant="secondary" />
            </View>
            <View style={styles.navCell}>
              <Button title={t('Next: Plan', 'Agla: Plan', 'اگلا: پلان')} onPress={goNext} />
            </View>
          </View>
        </View>
      ) : null}

      {step === 3 ? (
        <View>
          <Text style={styles.sectionTitle}>{t('Select a Plan', 'Plan Chunein', 'پلان منتخب کریں')}</Text>
          {plansLoading ? (
            <Text style={styles.muted}>{t('Loading plans...', 'Plans aa rahe hain...', 'پلانز لوڈ ہو رہے ہیں...')}</Text>
          ) : (
            <View style={styles.planList}>
              {plans.map(plan => {
                const active = selectedPlanId === plan.id;
                const freeTrial = isFreeTrialPlan(plan);
                const priceNum = Number(plan.price || 0);
                return (
                  <Pressable
                    key={plan.id}
                    onPress={() => setSelectedPlanId(plan.id)}
                    style={[styles.planCard, active && styles.planCardActive]}>
                    <View style={styles.planHeader}>
                      <Text style={[styles.planName, active && styles.planNameActive]}>{plan.name}</Text>
                      <Text style={[styles.planPrice, active && styles.planPriceActive]}>
                        {priceNum <= 0 ? 'Free' : `Rs ${priceNum.toLocaleString('en-US')}`}
                      </Text>
                    </View>
                    <Text style={[styles.planMeta, active && styles.planMetaActive]}>
                      {formatPlanDuration(plan)}
                    </Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.planBadgeText,
                            active ? styles.planBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {plan.max_shops} {plan.max_shops === 1 ? 'Shop' : 'Shops'}
                        </Text>
                      </View>
                      <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.planBadgeText,
                            active ? styles.planBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {plan.max_users} {plan.max_users === 1 ? 'User' : 'Users'}
                        </Text>
                      </View>
                      <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.limitBadge]}>
                        <Text
                          style={[
                            styles.planBadgeText,
                            active ? styles.planBadgeTextOnActive : styles.limitBadgeText,
                          ]}>
                          {(plan.max_investors ?? 0) > 0
                            ? `${plan.max_investors} ${plan.max_investors === 1 ? 'Investor' : 'Investors'}`
                            : 'No Investors'}
                        </Text>
                      </View>
                      {plan.allow_investor_view ? (
                        <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.trialBadge]}>
                          <Text
                            style={[
                              styles.planBadgeText,
                              active ? styles.planBadgeTextOnActive : styles.trialBadgeText,
                            ]}>
                            Investor View
                          </Text>
                        </View>
                      ) : null}
                      {freeTrial ? (
                        <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.trialBadge]}>
                          <Text
                            style={[
                              styles.planBadgeText,
                              active ? styles.planBadgeTextOnActive : styles.trialBadgeText,
                            ]}>
                            Free Trial
                          </Text>
                        </View>
                      ) : null}
                      {plan.is_one_time ? (
                        <View style={[styles.planBadge, active ? styles.planBadgeOnActive : styles.oneTimeBadge]}>
                          <Text
                            style={[
                              styles.planBadgeText,
                              active ? styles.planBadgeTextOnActive : styles.oneTimeBadgeText,
                            ]}>
                            One-Time
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {selectedIsFreeTrial ? (
            <View style={styles.trialInfoBox}>
              <Text style={styles.trialInfoTitle}>{t('Free Trial — Starts immediately, no payment needed', 'Muft Aazmaish — Foran shuru, koi adayegi nahi', 'مفت آزمائش — فوری شروع، کوئی ادائیگی نہیں')}</Text>
              <Text style={styles.trialInfoCopy}>
                {t(
                  `Your shop will be activated right away for ${selectedPlan ? formatPlanDuration(selectedPlan) : 'the trial period'}.`,
                  `Aap ki dukaan foran ${selectedPlan ? formatPlanDuration(selectedPlan) : 'aazmaishi muddat'} ke liye chalu ho jayegi.`,
                  `آپ کی دکان فوراً ${selectedPlan ? formatPlanDuration(selectedPlan) : 'آزمائشی مدت'} کے لیے فعال ہو جائے گی۔`,
                )}
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.sectionTitle}>{t('Payment Method', 'Adayegi ka Tareeqa', 'ادائیگی کا طریقہ')}</Text>
              <View style={styles.methodRow}>
                <Pressable
                  onPress={() => setPaymentMethod('ibft')}
                  style={[styles.methodBtn, paymentMethod === 'ibft' && styles.methodBtnActive]}>
                  <Text style={[styles.methodText, paymentMethod === 'ibft' && styles.methodTextActive]}>
                    {t('Bank / JazzCash / EasyPaisa', 'Bank / JazzCash / EasyPaisa', 'بینک / جیز کیش / ایزی پیسہ')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setPaymentMethod('cash')}
                  style={[styles.methodBtn, paymentMethod === 'cash' && styles.methodBtnActive]}>
                  <Text style={[styles.methodText, paymentMethod === 'cash' && styles.methodTextActive]}>{t('Cash', 'Naqad', 'نقد')}</Text>
                </Pressable>
              </View>

              {paymentMethod === 'ibft' ? (
                <View style={styles.bankBox}>
                  <Text style={styles.bankTitle}>{t('Send Payment To:', 'Raqam Yahan Bhejein:', 'ادائیگی یہاں بھیجیں:')}</Text>
                  <Text style={styles.bankLine}>HBL: PK00 HABB 0000 1234 5678 9012</Text>
                  <Text style={styles.bankLine}>JazzCash / EasyPaisa: 0300-0000000</Text>
                </View>
              ) : null}

              <Field
                label={t('Transaction Reference (Optional)', 'Hawala Number (Ikhtiyari)', 'ٹرانزیکشن نمبر (اختیاری)')}
                value={paymentReference}
                onChangeText={setPaymentReference}
                placeholder="e.g. TRX-12345"
              />
              <Field
                label={t('Payment Note (Optional)', 'Adayegi ki Tafseel (Ikhtiyari)', 'ادائیگی نوٹ (اختیاری)')}
                value={paymentNotes}
                onChangeText={setPaymentNotes}
                placeholder={t('e.g. Paid via JazzCash', 'Maslan JazzCash se bheje', 'مثلاً جیز کیش سے ادا کیا')}
              />

              {paymentMethod === 'ibft' ? (
                <View style={styles.uploadBox}>
                  <Text style={styles.uploadTitle}>{t('Payment Screenshot', 'Raseed ki Tasveer', 'ادائیگی کا اسکرین شاٹ')}</Text>
                  {screenshot?.uri ? (
                    <Image source={{uri: screenshot.uri}} style={styles.previewImage} resizeMode="cover" />
                  ) : (
                    <Text style={styles.muted}>{t('Upload your transfer receipt screenshot.', 'Adayegi ki raseed ki tasveer lagayein.', 'ادائیگی کی رسید کا اسکرین شاٹ اپ لوڈ کریں۔')}</Text>
                  )}
                  <View style={styles.navRow}>
                    <View style={styles.navCell}>
                      <Button title={t('Take Photo', 'Tasveer Lein', 'تصویر لیں')} onPress={() => pickScreenshot('camera')} variant="secondary" />
                    </View>
                    <View style={styles.navCell}>
                      <Button title={t('Gallery', 'Tasveerein', 'گیلری')} onPress={() => pickScreenshot('gallery')} variant="secondary" />
                    </View>
                  </View>
                </View>
              ) : null}
            </>
          )}

          <View style={styles.navRow}>
            <View style={styles.navCell}>
              <Button title={t('Back', 'Wapas', 'واپس')} onPress={() => setStep(2)} variant="secondary" />
            </View>
            <View style={styles.navCell}>
              <Button
                title={selectedIsFreeTrial ? t('Start Free Trial', 'Muft Aazmaish Shuru Karein', 'مفت آزمائش شروع کریں') : t('Register Shop', 'Dukaan Darj Karein', 'دکان رجسٹر کریں')}
                onPress={submit}
                loading={loading}
              />
            </View>
          </View>
        </View>
      ) : null}

      <AuthLinks navigate={navigate} currentRoute="shopRegister" />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  stepBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  stepItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepItemActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#86EFAC',
  },
  stepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    textAlign: 'center',
    lineHeight: 20,
    fontSize: 11,
    fontWeight: '900',
    color: colors.muted,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  stepNumActive: {
    color: '#FFFFFF',
    backgroundColor: colors.primary,
  },
  stepLabel: {
    flex: 1,
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  stepLabelActive: {
    color: colors.primaryDark,
  },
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
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  navCell: {
    flex: 1,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 8,
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 10,
  },
  planList: {
    gap: 8,
    marginBottom: 14,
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
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  planNameActive: {
    color: '#FFFFFF',
  },
  planPrice: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  planPriceActive: {
    color: '#FEF3C7',
  },
  planMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  planMetaActive: {
    color: '#D1FAE5',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  planBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  trialBadge: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  oneTimeBadge: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  limitBadge: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  limitBadgeText: {
    color: colors.text,
  },
  planBadgeOnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  planBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  trialBadgeText: {
    color: colors.primaryDark,
  },
  oneTimeBadgeText: {
    color: colors.muted,
  },
  planBadgeTextOnActive: {
    color: '#FFFFFF',
  },
  trialInfoBox: {
    borderRadius: 14,
    padding: 13,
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
  methodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  methodBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  methodBtnActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  methodText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  methodTextActive: {
    color: '#FFFFFF',
  },
  bankBox: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 3,
  },
  bankTitle: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '900',
  },
  bankLine: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  uploadBox: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  uploadTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  shopTypeBlock: {
    marginBottom: 14,
  },
  typeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  typeChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  typeChipTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  switchTextWrap: {
    flex: 1,
  },
  switchLabel: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '900',
  },
  switchHint: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});
