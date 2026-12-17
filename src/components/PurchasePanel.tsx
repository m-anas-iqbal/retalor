import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {createSupplierApi, listSuppliersApi} from '../api/khata';
import {createPurchaseApi, deletePurchaseApi, listPurchasesApi} from '../api/purchases';
import {colors} from '../theme/theme';
import type {Purchase, PurchaseSummary, Shop, Supplier, UploadAsset} from '../types/api';
import {formatDateRange, formatPKR, formatTimeRange, todayLocalDate} from '../utils/format';
import {useLang} from '../utils/i18n';
import {DateTimeField} from './DateTimeField';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {useOnScrollEnd} from './PageShell';
import {SelectField} from './SelectField';

type Props = {
  token: string;
  shop: Shop;
};

type PurchaseView = 'list' | 'form';

const emptySummary: PurchaseSummary = {
  today_total: 0,
  month_total: 0,
  filtered_total: 0,
  credit_due: 0,
  total_entries: 0,
};

export function PurchasePanel({token, shop}: Props) {
  const {t} = useLang();
  const [view, setView] = useState<PurchaseView>('list');
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalPurchases, setTotalPurchases] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [summary, setSummary] = useState<PurchaseSummary>(emptySummary);

  const [amount, setAmount] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'cash' | 'credit' | 'partial'>('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [startDate, setStartDate] = useState(todayLocalDate());
  const [endDate, setEndDate] = useState(todayLocalDate());
  const [showDateTime, setShowDateTime] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('21:00');
  const [description, setDescription] = useState('');
  const [slip, setSlip] = useState<UploadAsset | undefined>();

  const [showQuickSupplier, setShowQuickSupplier] = useState(false);
  const [quickSupplierName, setQuickSupplierName] = useState('');
  const [quickSupplierPhone, setQuickSupplierPhone] = useState('');
  const [quickSupplierCompany, setQuickSupplierCompany] = useState('');
  const [savingSupplier, setSavingSupplier] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const supplierOptions = useMemo(
    () => [
      {label: t('Walk-in / Cash Supplier', 'Naqad Supplier', 'نقد سپلائر'), value: ''},
      ...suppliers.map(s => ({
        label: s.company ? `${s.name} (${s.company})` : s.name,
        value: String(s.id),
      })),
    ],
    [suppliers, t],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [purchasesRes, suppliersRes] = await Promise.all([
        listPurchasesApi(token, shop.id, {page: 1}),
        listSuppliersApi(token, shop.id).catch(() => null),
      ]);
      const paginated = purchasesRes.data?.purchases;
      setPurchases(paginated?.data || []);
      setPage(paginated?.current_page || 1);
      setLastPage(paginated?.last_page || 1);
      setTotalPurchases(paginated?.total || paginated?.data?.length || 0);
      setSummary(purchasesRes.data?.summary || emptySummary);
      if (suppliersRes?.data?.suppliers) {
        setSuppliers(suppliersRes.data.suppliers);
      }
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load purchases.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  const loadMorePurchases = useCallback(async () => {
    if (view !== 'list' || loadingMore || loading || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const nextPage = page + 1;
      const purchasesRes = await listPurchasesApi(token, shop.id, {page: nextPage});
      const paginated = purchasesRes.data?.purchases;
      const nextItems = paginated?.data || [];
      setPurchases(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !existingIds.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalPurchases(paginated?.total || totalPurchases);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not load more purchases.', 'Mazeed khareedari load nahi ho saki.', 'مزید خریداری لوڈ نہیں ہو سکی۔'));
    } finally {
      setLoadingMore(false);
    }
  }, [lastPage, loading, loadingMore, page, shop.id, t, token, totalPurchases, view]);

  useOnScrollEnd(loadMorePurchases);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function openAddForm() {
    const today = todayLocalDate();
    setAmount('');
    setSupplierId('');
    setPaymentStatus('cash');
    setPaidAmount('');
    setStartDate(today);
    setEndDate(today);
    setShowDateTime(false);
    setStartTime('09:00');
    setEndTime('21:00');
    setDescription('');
    setSlip(undefined);
    setShowQuickSupplier(false);
    setQuickSupplierName('');
    setQuickSupplierPhone('');
    setQuickSupplierCompany('');
    setError('');
    setMessage('');
    setView('form');
  }

  async function saveQuickSupplier() {
    if (!quickSupplierName.trim()) {
      setError('Enter supplier name.');
      return;
    }

    setSavingSupplier(true);
    setError('');
    try {
      const response = await createSupplierApi(token, shop.id, {
        name: quickSupplierName.trim(),
        phone: quickSupplierPhone.trim() || undefined,
        company: quickSupplierCompany.trim() || undefined,
      });
      const created = response.data!.supplier;
      setSuppliers(prev => [created, ...prev]);
      setSupplierId(String(created.id));
      setQuickSupplierName('');
      setQuickSupplierPhone('');
      setQuickSupplierCompany('');
      setShowQuickSupplier(false);
      setMessage(`Supplier "${created.name}" added & selected.`);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not add supplier.');
    } finally {
      setSavingSupplier(false);
    }
  }

  async function pickSlip(source: 'camera' | 'gallery') {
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

      setSlip({
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        fileName: asset.fileName || 'purchase-slip.jpg',
      });
    } catch {
      setError('Could not open camera or gallery.');
    }
  }

  async function savePurchase() {
    const amountNum = Number(amount);
    if (!amount.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Enter a valid purchase amount.');
      return;
    }

    let resolvedPaidAmount: number | undefined;
    if (paymentStatus === 'partial') {
      const paidNum = Number(paidAmount);
      if (!Number.isFinite(paidNum) || paidNum < 0 || paidNum > amountNum) {
        setError('Paid amount must be between 0 and total amount.');
        return;
      }
      resolvedPaidAmount = paidNum;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await createPurchaseApi(token, shop.id, {
        amount: amountNum,
        supplier_id: supplierId ? Number(supplierId) : undefined,
        payment_status: paymentStatus,
        paid_amount: resolvedPaidAmount,
        start_date: startDate,
        end_date: showDateTime ? endDate || startDate : startDate,
        ...(showDateTime ? {start_time: startTime, end_time: endTime} : {}),
        description: description.trim() || undefined,
        slip_image: slip,
      });

      setMessage('Purchase saved.');
      setView('list');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not save purchase.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: Purchase) {
    Alert.alert('Delete Purchase', `Delete purchase of ${formatPKR(item.amount)}?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setError('');
          setMessage('');
          try {
            await deletePurchaseApi(token, shop.id, item.id);
            setMessage('Purchase deleted.');
            await refresh();
          } catch (exception) {
            setError(exception instanceof Error ? exception.message : 'Could not delete purchase.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      {loading && purchases.length === 0 ? <LoadingOverlay text={t('Loading purchases', 'Khareedari load ho rahi hai', 'خریداری لوڈ ہو رہی ہے')} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.headerRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>{t('Add Purchase', 'Nayi Khareedari', 'نئی خریداری')}</Text>
              <Text style={styles.shopBadge}>{t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}</Text>
            </View>
            <Pressable onPress={() => setView('list')} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t('Cancel', 'Band Karein', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>

          <Field
            label={t('Total Bill Amount (Rs)', 'Kul Bill Raqam (Rs)', 'کل بل کی رقم (روپے)')}
            value={amount}
            onChangeText={setAmount}
            placeholder="e.g. 15000"
            keyboardType="decimal-pad"
          />

          <View style={styles.supplierHeaderRow}>
            <Text style={styles.fieldLabelInline}>{t('Supplier (Optional)', 'Supplier (Ikhtiyari)', 'سپلائر (اختیاری)')}</Text>
            <Pressable
              onPress={() => {
                setShowQuickSupplier(prev => !prev);
                setError('');
              }}
              style={styles.quickAddLink}>
              <Text style={styles.quickAddLinkText}>
                {showQuickSupplier ? t('Close', 'Band Karein', 'بند کریں') : t('+ New Supplier', '+ Naya Supplier', '+ نیا سپلائر')}
              </Text>
            </Pressable>
          </View>

          {showQuickSupplier ? (
            <View style={styles.quickSupplierBox}>
              <Field
                label={t('Supplier Name', 'Supplier ka Naam', 'سپلائر کا نام')}
                value={quickSupplierName}
                onChangeText={setQuickSupplierName}
                placeholder="e.g. Hamza Traders"
              />
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Field
                    label={t('Phone (Optional)', 'Phone (Ikhtiyari)', 'فون (اختیاری)')}
                    value={quickSupplierPhone}
                    onChangeText={setQuickSupplierPhone}
                    placeholder="03001234567"
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={styles.col}>
                  <Field
                    label={t('Company (Optional)', 'Company (Ikhtiyari)', 'کمپنی (اختیاری)')}
                    value={quickSupplierCompany}
                    onChangeText={setQuickSupplierCompany}
                    placeholder="Wholesale Co."
                  />
                </View>
              </View>
              <Button title={t('Save & Select Supplier', 'Mehfooz aur Muntakhib Karein', 'محفوظ اور منتخب کریں')} onPress={saveQuickSupplier} loading={savingSupplier} />
            </View>
          ) : null}

          <SelectField
            label=""
            value={supplierId}
            options={supplierOptions}
            onChange={setSupplierId}
            placeholder={t('Choose supplier', 'Supplier chunein', 'سپلائر منتخب کریں')}
            emptyLabel={t('Tap + New Supplier above', 'Upar + Naya Supplier dabayein', 'اوپر + نیا سپلائر دبائیں')}
          />

          <Text style={styles.fieldLabel}>{t('Payment Type', 'Adayegi ka Tariqa', 'ادائیگی کا طریقہ')}</Text>
          <View style={styles.pillRow}>
            <PaymentPill label={t('Cash', 'Naqad', 'نقد')} active={paymentStatus === 'cash'} onPress={() => setPaymentStatus('cash')} />
            <PaymentPill label={t('Credit', 'Udhaar', 'ادھار')} active={paymentStatus === 'credit'} onPress={() => setPaymentStatus('credit')} />
            <PaymentPill label={t('Partial', 'Aadha', 'جزوی')} active={paymentStatus === 'partial'} onPress={() => setPaymentStatus('partial')} />
          </View>

          {paymentStatus === 'partial' ? (
            <Field
              label={t('Paid Now (Rs)', 'Abhi Ada Kiye (Rs)', 'ابھی ادا کیے (روپے)')}
              value={paidAmount}
              onChangeText={setPaidAmount}
              placeholder="e.g. 5000"
              keyboardType="decimal-pad"
            />
          ) : null}

          <DateTimeField
            label={showDateTime ? t('Start Date', 'Shuru ki Tareekh', 'شروع کی تاریخ') : t('Purchase Date', 'Khareedari ki Tareekh', 'خریداری کی تاریخ')}
            value={startDate}
            mode="date"
            onChange={nextDate => {
              setStartDate(nextDate);
              if (!showDateTime || endDate < nextDate) {
                setEndDate(nextDate);
              }
            }}
            placeholder="YYYY-MM-DD"
          />

          <Pressable onPress={() => setShowDateTime(prev => !prev)} style={styles.toggleLink}>
            <Text style={styles.toggleLinkText}>
              {showDateTime
                ? t('− Hide end date & time', '− Khatam tareekh aur waqt chupayein', '− اختتام تاریخ اور وقت چھپائیں')
                : t('+ Multi-day / shift date & time (optional)', '+ Tareekh aur waqt (ikhtiyari)', '+ تاریخ اور وقت (اختیاری)')}
            </Text>
          </Pressable>

          {showDateTime ? (
            <>
              <DateTimeField label={t('End Date', 'Khatam ki Tareekh', 'اختتام کی تاریخ')} value={endDate} mode="date" onChange={setEndDate} placeholder="YYYY-MM-DD" />
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <DateTimeField label={t('Start time', 'Shuru waqt', 'شروع وقت')} value={startTime} mode="time" onChange={setStartTime} />
                </View>
                <View style={styles.col}>
                  <DateTimeField label={t('End time', 'Khatam waqt', 'اختتام وقت')} value={endTime} mode="time" onChange={setEndTime} />
                </View>
              </View>
            </>
          ) : null}

          <Field
            label={t('Items / Note (Optional)', 'Tafseel / Note (Ikhtiyari)', 'تفصیل / نوٹ (اختیاری)')}
            value={description}
            onChangeText={setDescription}
            placeholder={t('e.g. 10 cartons oil & sugar', 'Maslan 10 carton tail aur cheeni', 'مثلاً 10 کارٹن تیل اور چینی')}
            multiline
          />

          <View style={styles.uploadBox}>
            <Text style={styles.uploadTitle}>{t('Bill / Slip Photo (Optional)', 'Bill / Parchi Tasveer (Ikhtiyari)', 'بل / رسید کی تصویر (اختیاری)')}</Text>
            {slip?.uri ? (
              <View style={styles.previewWrap}>
                <Image source={{uri: slip.uri}} style={styles.previewImage} resizeMode="cover" />
                <Text style={styles.uploadMeta} numberOfLines={1}>
                  {slip.fileName}
                </Text>
              </View>
            ) : (
              <Text style={styles.uploadMeta}>{t('Attach a photo of the supplier bill or receipt.', 'Supplier ke bill ya parchi ki tasveer lagayein.', 'سپلائر کے بل یا رسید کی تصویر منسلک کریں۔')}</Text>
            )}
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Button title={t('Take Photo', 'Tasveer Lein', 'تصویر لیں')} onPress={() => pickSlip('camera')} variant="secondary" />
              </View>
              <View style={styles.col}>
                <Button title={t('Gallery', 'Gallery', 'گیلری')} onPress={() => pickSlip('gallery')} variant="secondary" />
              </View>
            </View>
            {slip ? <Button title={t('Remove Photo', 'Tasveer Hatayein', 'تصویر ہٹائیں')} onPress={() => setSlip(undefined)} variant="secondary" /> : null}
          </View>

          <Button title={t('Save Purchase', 'Mehfooz Karein', 'محفوظ کریں')} onPress={savePurchase} loading={saving} />
        </View>
      ) : (
        <>
          <Pressable onPress={openAddForm} style={styles.addMainBtn}>
            <Text style={styles.addMainText}>{t('+ Add Purchase', '+ Nayi Khareedari', '+ نئی خریداری')}</Text>
          </Pressable>

          <View style={styles.summaryGrid}>
            <SummaryCard label={t('Today', 'Aaj', 'آج')} value={formatPKR(summary.today_total)} />
            <SummaryCard label={t('This Month', 'Is Mahine', 'اس مہینے')} value={formatPKR(summary.month_total)} />
            <SummaryCard label={t('Credit Due', 'Udhaar Baqaya', 'بقایا ادھار')} value={formatPKR(summary.credit_due)} warn={summary.credit_due > 0} />
            <SummaryCard label={t('Entries', 'Indrajaat', 'اندراجات')} value={String(summary.total_entries)} />
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>{t('Recent Purchases', 'Haalia Khareedari', 'حالیہ خریداری')}</Text>
            {purchases.length === 0 ? (
              <Text style={styles.emptyText}>
                {t(
                  'No purchases recorded yet. Tap “+ Add Purchase” above.',
                  'Abhi koi khareedari darj nahi. Upar "+ Nayi Khareedari" dabayein.',
                  'ابھی کوئی خریداری درج نہیں۔ اوپر "+ نئی خریداری" دبائیں۔',
                )}
              </Text>
            ) : (
              purchases.map(item => {
                const due = Math.max(0, Number(item.amount || 0) - Number(item.paid_amount || 0));
                return (
                  <View key={item.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.cardMain}>
                        <Text style={styles.amount}>{formatPKR(item.amount)}</Text>
                        <Text style={styles.supplierName}>{item.supplier?.name || t('Cash Supplier', 'Naqad Supplier', 'نقد سپلائر')}</Text>
                      </View>
                      <View style={styles.cardRight}>
                        <View
                          style={[
                            styles.statusPill,
                            item.payment_status === 'cash'
                              ? styles.statusCash
                              : item.payment_status === 'credit'
                              ? styles.statusCredit
                              : styles.statusPartial,
                          ]}>
                          <Text
                            style={[
                              styles.statusText,
                              item.payment_status === 'cash'
                                ? styles.statusCashText
                                : item.payment_status === 'credit'
                                ? styles.statusCreditText
                                : styles.statusPartialText,
                            ]}>
                            {item.payment_status === 'credit'
                              ? t('CREDIT', 'UDHAAR', 'ادھار')
                              : item.payment_status === 'cash'
                              ? t('CASH', 'NAQAD', 'نقد')
                              : t('PARTIAL', 'AADHA', 'جزوی')}
                          </Text>
                        </View>
                        <Pressable onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
                          <Text style={styles.deleteBtnText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                        </Pressable>
                      </View>
                    </View>

                    <Text style={styles.meta}>
                      {formatDateRange(item.start_date, item.end_date)}
                      {formatTimeRange(item.start_time, item.end_time)
                        ? ` · ${formatTimeRange(item.start_time, item.end_time)}`
                        : ''}
                    </Text>
                    {due > 0 ? (
                      <Text style={styles.dueText}>
                        {t('Paid', 'Ada', 'ادا')} {formatPKR(item.paid_amount)} · {t('Due', 'Baqaya', 'بقایا')} {formatPKR(due)}
                      </Text>
                    ) : null}
                    {item.description ? <Text style={styles.meta}>{item.description}</Text> : null}
                    {item.slip_url || item.slip_path ? (
                      <View style={styles.slipPill}>
                        <Text style={styles.slipBadge}>{t('Slip Attached', 'Parchi Lagi Hai', 'رسید منسلک ہے')}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
            {loadingMore ? (
              <View style={styles.loadingMoreRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingMoreText}>{t('Loading more...', 'Mazeed load ho raha hai...', 'مزید لوڈ ہو رہا ہے...')}</Text>
              </View>
            ) : page < lastPage ? (
              <Text style={styles.paginationFooter}>
                {t(
                  `Showing ${purchases.length} of ${totalPurchases}`,
                  `${totalPurchases} mein se ${purchases.length} dikhaye ja rahe hain`,
                  `${totalPurchases} میں سے ${purchases.length} دکھائے جا رہے ہیں`,
                )}
              </Text>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

function SummaryCard({label, value, warn = false}: {label: string; value: string; warn?: boolean}) {
  return (
    <View style={[styles.summaryCard, warn && styles.summaryCardWarn]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, warn && styles.summaryValueWarn]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function PaymentPill({label, active, onPress}: {label: string; active: boolean; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minHeight: 200,
    position: 'relative',
  },
  addMainBtn: {
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMainText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryCard: {
    width: '48%',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryCardWarn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  summaryValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  summaryValueWarn: {
    color: '#B91C1C',
  },
  panel: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  formTitleWrap: {
    flex: 1,
    gap: 2,
  },
  shopBadge: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  panelTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 4,
  },
  cancelBtn: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 13,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  supplierHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  fieldLabelInline: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  quickAddLink: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  quickAddLinkText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '900',
  },
  quickSupplierBox: {
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  pill: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  toggleLink: {
    paddingVertical: 6,
    marginBottom: 10,
  },
  toggleLinkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 8,
  },
  col: {
    flex: 1,
  },
  uploadBox: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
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
  uploadMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  previewWrap: {
    gap: 6,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  emptyText: {
    color: colors.muted,
    lineHeight: 20,
  },
  card: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    gap: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardMain: {
    flex: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  amount: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  supplierName: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  statusCash: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusCredit: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusPartial: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '900',
  },
  statusCashText: {
    color: '#047857',
  },
  statusCreditText: {
    color: '#B91C1C',
  },
  statusPartialText: {
    color: '#B45309',
  },
  deleteBtn: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteBtnText: {
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: '900',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
  },
  dueText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '800',
  },
  slipPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginTop: 2,
  },
  slipBadge: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },
  loadingMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  loadingMoreText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  paginationFooter: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 4,
  },
});
