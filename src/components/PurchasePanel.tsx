import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {createSupplierApi, listSuppliersApi} from '../api/khata';
import {createPurchaseApi, deletePurchaseApi, listPurchasesApi} from '../api/purchases';
import {colors} from '../theme/theme';
import type {Purchase, PurchaseSummary, Shop, Supplier, UploadAsset} from '../types/api';
import {formatDateRange, formatPKR, formatTimeRange, todayLocalDate} from '../utils/format';
import {DateTimeField} from './DateTimeField';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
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
      {label: 'Walk-in / Cash Supplier', value: ''},
      ...suppliers.map(s => ({
        label: s.company ? `${s.name} (${s.company})` : s.name,
        value: String(s.id),
      })),
    ],
    [suppliers],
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

  async function loadMorePurchases() {
    if (loadingMore || page >= lastPage) {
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
      setError(exception instanceof Error ? exception.message : 'Could not load more purchases.');
    } finally {
      setLoadingMore(false);
    }
  }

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
      {loading && purchases.length === 0 ? <LoadingOverlay text="Loading purchases" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.headerRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>Add Purchase</Text>
              <Text style={styles.shopBadge}>For: {shop.name}</Text>
            </View>
            <Pressable onPress={() => setView('list')} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>

          <Field
            label="Total Bill Amount (Rs)"
            value={amount}
            onChangeText={setAmount}
            placeholder="e.g. 15000"
            keyboardType="decimal-pad"
          />

          <View style={styles.supplierHeaderRow}>
            <Text style={styles.fieldLabelInline}>Supplier (Optional)</Text>
            <Pressable
              onPress={() => {
                setShowQuickSupplier(prev => !prev);
                setError('');
              }}
              style={styles.quickAddLink}>
              <Text style={styles.quickAddLinkText}>
                {showQuickSupplier ? 'Close' : '+ New Supplier'}
              </Text>
            </Pressable>
          </View>

          {showQuickSupplier ? (
            <View style={styles.quickSupplierBox}>
              <Field
                label="Supplier Name"
                value={quickSupplierName}
                onChangeText={setQuickSupplierName}
                placeholder="e.g. Hamza Traders"
              />
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Field
                    label="Phone (Optional)"
                    value={quickSupplierPhone}
                    onChangeText={setQuickSupplierPhone}
                    placeholder="03001234567"
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={styles.col}>
                  <Field
                    label="Company (Optional)"
                    value={quickSupplierCompany}
                    onChangeText={setQuickSupplierCompany}
                    placeholder="Wholesale Co."
                  />
                </View>
              </View>
              <Button title="Save & Select Supplier" onPress={saveQuickSupplier} loading={savingSupplier} />
            </View>
          ) : null}

          <SelectField
            label=""
            value={supplierId}
            options={supplierOptions}
            onChange={setSupplierId}
            placeholder="Choose supplier"
            emptyLabel="Tap + New Supplier above"
          />

          <Text style={styles.fieldLabel}>Payment Type</Text>
          <View style={styles.pillRow}>
            <PaymentPill label="Cash" active={paymentStatus === 'cash'} onPress={() => setPaymentStatus('cash')} />
            <PaymentPill label="Udhaar" active={paymentStatus === 'credit'} onPress={() => setPaymentStatus('credit')} />
            <PaymentPill label="Partial" active={paymentStatus === 'partial'} onPress={() => setPaymentStatus('partial')} />
          </View>

          {paymentStatus === 'partial' ? (
            <Field
              label="Paid Now (Rs)"
              value={paidAmount}
              onChangeText={setPaidAmount}
              placeholder="e.g. 5000"
              keyboardType="decimal-pad"
            />
          ) : null}

          <DateTimeField
            label={showDateTime ? 'Start Date' : 'Purchase Date'}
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
              {showDateTime ? '− Hide end date & time' : '+ Multi-day / shift date & time (optional)'}
            </Text>
          </Pressable>

          {showDateTime ? (
            <>
              <DateTimeField label="End Date" value={endDate} mode="date" onChange={setEndDate} placeholder="YYYY-MM-DD" />
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <DateTimeField label="Start time" value={startTime} mode="time" onChange={setStartTime} />
                </View>
                <View style={styles.col}>
                  <DateTimeField label="End time" value={endTime} mode="time" onChange={setEndTime} />
                </View>
              </View>
            </>
          ) : null}

          <Field
            label="Items / Note (Optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. 10 cartons oil & sugar"
            multiline
          />

          <View style={styles.uploadBox}>
            <Text style={styles.uploadTitle}>Bill / Slip Photo (Optional)</Text>
            {slip?.uri ? (
              <View style={styles.previewWrap}>
                <Image source={{uri: slip.uri}} style={styles.previewImage} resizeMode="cover" />
                <Text style={styles.uploadMeta} numberOfLines={1}>
                  {slip.fileName}
                </Text>
              </View>
            ) : (
              <Text style={styles.uploadMeta}>Attach a photo of the supplier bill or receipt.</Text>
            )}
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Button title="Take Photo" onPress={() => pickSlip('camera')} variant="secondary" />
              </View>
              <View style={styles.col}>
                <Button title="Gallery" onPress={() => pickSlip('gallery')} variant="secondary" />
              </View>
            </View>
            {slip ? <Button title="Remove Photo" onPress={() => setSlip(undefined)} variant="secondary" /> : null}
          </View>

          <Button title="Save Purchase" onPress={savePurchase} loading={saving} />
        </View>
      ) : (
        <>
          <Pressable onPress={openAddForm} style={styles.addMainBtn}>
            <Text style={styles.addMainText}>+ Add Purchase</Text>
          </Pressable>

          <View style={styles.summaryGrid}>
            <SummaryCard label="Today" value={formatPKR(summary.today_total)} />
            <SummaryCard label="This Month" value={formatPKR(summary.month_total)} />
            <SummaryCard label="Credit Due" value={formatPKR(summary.credit_due)} warn={summary.credit_due > 0} />
            <SummaryCard label="Entries" value={String(summary.total_entries)} />
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Recent Purchases</Text>
            {purchases.length === 0 ? (
              <Text style={styles.emptyText}>No purchases recorded yet. Tap “+ Add Purchase” above.</Text>
            ) : (
              purchases.map(item => {
                const due = Math.max(0, Number(item.amount || 0) - Number(item.paid_amount || 0));
                return (
                  <View key={item.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.cardMain}>
                        <Text style={styles.amount}>{formatPKR(item.amount)}</Text>
                        <Text style={styles.supplierName}>{item.supplier?.name || 'Cash Supplier'}</Text>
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
                            {item.payment_status === 'credit' ? 'UDHAAR' : item.payment_status.toUpperCase()}
                          </Text>
                        </View>
                        <Pressable onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
                          <Text style={styles.deleteBtnText}>Delete</Text>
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
                        Paid {formatPKR(item.paid_amount)} · Due {formatPKR(due)}
                      </Text>
                    ) : null}
                    {item.description ? <Text style={styles.meta}>{item.description}</Text> : null}
                    {item.slip_url || item.slip_path ? (
                      <View style={styles.slipPill}>
                        <Text style={styles.slipBadge}>Slip Attached</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
            {page < lastPage ? (
              <Button
                title={`Load More (Showing ${purchases.length} of ${totalPurchases})`}
                onPress={loadMorePurchases}
                loading={loadingMore}
                variant="secondary"
              />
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
});
