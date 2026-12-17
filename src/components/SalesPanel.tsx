import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {createSaleApi, deleteSaleApi, listSalesApi, updateSaleApi} from '../api/sales';
import {colors} from '../theme/theme';
import type {Sale, SaleSummary, Shop} from '../types/api';
import {formatDateRange, formatPKR, formatTimeRange} from '../utils/format';
import {useLang} from '../utils/i18n';
import {enqueueOfflineAction, isOfflineNetworkError} from '../utils/offlineQueue';
import {DateTimeField} from './DateTimeField';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {useOnScrollEnd} from './PageShell';

type Props = {
  token: string;
  shop: Shop;
};

type SalesView = 'list' | 'form';

const emptySummary: SaleSummary = {
  today_total: 0,
  month_total: 0,
  overall_total: 0,
  filtered_total: 0,
  total_entries: 0,
};

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

function startOfMonth() {
  const date = new Date();
  date.setDate(1);
  return formatLocalDate(date);
}

function money(value: number | string) {
  return formatPKR(value);
}

export function SalesPanel({token, shop}: Props) {
  const {t} = useLang();
  const [view, setView] = useState<SalesView>('list');
  const [salesItems, setSalesItems] = useState<Sale[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalSales, setTotalSales] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState<SaleSummary>(emptySummary);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saleDate, setSaleDate] = useState(formatLocalDate(new Date()));
  const [endDate, setEndDate] = useState(formatLocalDate(new Date()));
  const [showShiftTime, setShowShiftTime] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('21:00');
  const [salesAmount, setSalesAmount] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const hasFilters = useMemo(() => Boolean(dateFrom || dateTo), [dateFrom, dateTo]);

  const refresh = useCallback(
    async (filters?: {date_from?: string; date_to?: string}) => {
      setLoading(true);
      setError('');

      try {
        const response = await listSalesApi(token, shop.id, {...filters, page: 1});
        const paginated = response.data?.sales;
        setSalesItems(paginated?.data || []);
        setPage(paginated?.current_page || 1);
        setLastPage(paginated?.last_page || 1);
        setTotalSales(paginated?.total || paginated?.data?.length || 0);
        setSummary(response.data?.summary || emptySummary);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Sales load failed.');
      } finally {
        setLoading(false);
      }
    },
    [shop.id, token],
  );

  const loadMoreSales = useCallback(async () => {
    if (view !== 'list' || loadingMore || loading || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const nextPage = page + 1;
      const response = await listSalesApi(token, shop.id, {
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page: nextPage,
      });
      const paginated = response.data?.sales;
      const nextItems = paginated?.data || [];
      setSalesItems(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !existingIds.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalSales(paginated?.total || totalSales);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not load more sales.', 'Mazeed bikri load nahi ho saki.', 'مزید فروخت لوڈ نہیں ہو سکی۔'));
    } finally {
      setLoadingMore(false);
    }
  }, [dateFrom, dateTo, lastPage, loading, loadingMore, page, shop.id, t, token, totalSales, view]);

  useOnScrollEnd(loadMoreSales);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function openAddForm() {
    const today = formatLocalDate(new Date());
    setEditingId(null);
    setSaleDate(today);
    setEndDate(today);
    setSalesAmount('');
    setShowShiftTime(false);
    setStartTime('09:00');
    setEndTime('21:00');
    setError('');
    setMessage('');
    setView('form');
  }

  function openEditForm(item: Sale) {
    const itemStartDate = item.start_date || item.sale_date || formatLocalDate(new Date());
    const itemEndDate = item.end_date || itemStartDate;
    setEditingId(item.id);
    setSaleDate(itemStartDate);
    setEndDate(itemEndDate);
    setSalesAmount(String(item.sales || ''));
    const hasShift = Boolean(item.start_time || item.end_time || itemEndDate !== itemStartDate);
    setShowShiftTime(hasShift);
    setStartTime(item.start_time || '09:00');
    setEndTime(item.end_time || '21:00');
    setError('');
    setMessage('');
    setView('form');
  }

  function backToList() {
    setEditingId(null);
    setView('list');
  }

  async function saveSale() {
    const amountNum = Number(salesAmount);
    if (!salesAmount.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setError(t('Enter a valid sale amount.', 'Sahi bikri ki raqam darj karein.', 'درست فروخت کی رقم درج کریں۔'));
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    const resolvedEndDate = showShiftTime ? endDate || saleDate : saleDate;
    const payload = {
      sale_date: saleDate,
      start_date: saleDate,
      end_date: resolvedEndDate,
      sales: amountNum,
      ...(showShiftTime ? {start_time: startTime, end_time: endTime} : {}),
    };

    try {
      if (editingId) {
        await updateSaleApi(token, shop.id, editingId, payload);
        setMessage(t('Sale updated.', 'Bikri tabdeel ho gayi.', 'فروخت اپ ڈیٹ ہو گئی۔'));
      } else {
        await createSaleApi(token, shop.id, payload);
        setMessage(t('Sale saved.', 'Bikri mehfooz ho gayi.', 'فروخت محفوظ ہو گئی۔'));
      }

      setEditingId(null);
      setSalesAmount('');
      setView('list');
      await refresh({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
    } catch (exception) {
      if (!editingId && isOfflineNetworkError(exception)) {
        await enqueueOfflineAction({kind: 'sale', shopId: shop.id, payload});
        setSalesAmount('');
        setView('list');
        setMessage(
          t(
            'Saved offline — tap Sync when internet returns.',
            'Offline mehfooz ho gaya — internet aane par Sync dabayein.',
            'آف لائن محفوظ ہو گیا — انٹرنیٹ آنے پر سنک دبائیں۔',
          ),
        );
      } else {
        setError(exception instanceof Error ? exception.message : t('Could not save sale.', 'Bikri mehfooz nahi ho saki.', 'فروخت محفوظ نہیں ہو سکی۔'));
      }
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: Sale) {
    Alert.alert(
      t('Delete Sale', 'Bikri Mitayein', 'فروخت حذف کریں'),
      t(
        `Delete sale of ${money(item.sales)} on ${item.sale_date}?`,
        `Kya ${money(item.sales)} ki bikri mitayein?`,
        `کیا آپ ${money(item.sales)} کی فروخت حذف کرنا چاہتے ہیں؟`,
      ),
      [
        {text: t('Cancel', 'Band Karein', 'منسوخ کریں'), style: 'cancel'},
        {
          text: t('Delete', 'Mitayein', 'حذف کریں'),
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            setError('');
            setMessage('');
            try {
              await deleteSaleApi(token, shop.id, item.id);
              setMessage(t('Sale deleted.', 'Bikri mit gayi.', 'فروخت حذف ہو گئی۔'));
              await refresh({
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
              });
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : t('Could not delete sale.', 'Bikri mit nahi saki.', 'فروخت حذف نہیں ہو سکی۔'));
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  async function applyQuickFilter(preset: 'today' | '7d' | 'month' | 'all') {
    setMessage('');
    if (preset === 'today') {
      const today = formatLocalDate(new Date());
      setDateFrom(today);
      setDateTo(today);
      await refresh({date_from: today, date_to: today});
      return;
    }
    if (preset === '7d') {
      const from = shiftDays(-6);
      const to = formatLocalDate(new Date());
      setDateFrom(from);
      setDateTo(to);
      await refresh({date_from: from, date_to: to});
      return;
    }
    if (preset === 'month') {
      const from = startOfMonth();
      const to = formatLocalDate(new Date());
      setDateFrom(from);
      setDateTo(to);
      await refresh({date_from: from, date_to: to});
      return;
    }
    setDateFrom('');
    setDateTo('');
    await refresh();
  }

  async function applyCustomFilters() {
    setMessage('');
    await refresh({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    });
  }

  return (
    <View style={styles.container}>
      {loading && salesItems.length === 0 ? <LoadingOverlay text={t('Loading sales', 'Bikri load ho rahi hai', 'فروخت لوڈ ہو رہی ہے')} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>
                {editingId ? t('Edit Sale', 'Bikri Tabdeel Karein', 'فروخت میں ترمیم کریں') : t('Add Sale', 'Nayi Bikri', 'نئی فروخت')}
              </Text>
              <Text style={styles.shopBadge}>
                {t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}
              </Text>
            </View>
            <Pressable onPress={backToList} style={styles.linkButton}>
              <Text style={styles.linkText}>{t('Cancel', 'Band Karein', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>

          <Field
            label={t('Sale Amount (Rs)', 'Bikri ki Raqam (Rs)', 'فروخت کی رقم (روپے)')}
            value={salesAmount}
            onChangeText={setSalesAmount}
            placeholder="e.g. 5000"
            keyboardType="decimal-pad"
            autoFocus={!editingId}
          />

          <DateTimeField
            label={showShiftTime ? t('Start Date', 'Shuru ki Tareekh', 'شروع کی تاریخ') : t('Date', 'Tareekh', 'تاریخ')}
            value={saleDate}
            mode="date"
            onChange={nextDate => {
              setSaleDate(nextDate);
              if (!showShiftTime || endDate < nextDate) {
                setEndDate(nextDate);
              }
            }}
            placeholder="YYYY-MM-DD"
          />

          <Pressable
            onPress={() => setShowShiftTime(prev => !prev)}
            style={styles.toggleLink}>
            <Text style={styles.toggleLinkText}>
              {showShiftTime
                ? t('− Hide shift date & time', '− Shift tareekh aur waqt chupayein', '− شفٹ تاریخ اور وقت چھپائیں')
                : t('+ Multi-day / overnight shift time (optional)', '+ Shift tareekh aur waqt (ikhtiyari)', '+ شفٹ تاریخ اور وقت (اختیاری)')}
            </Text>
          </Pressable>

          {showShiftTime ? (
            <>
              <DateTimeField
                label={t('End Date', 'Khatam ki Tareekh', 'اختتام کی تاریخ')}
                value={endDate}
                mode="date"
                onChange={setEndDate}
                placeholder="YYYY-MM-DD"
              />
              <View style={styles.timeRow}>
                <View style={styles.timeCell}>
                  <DateTimeField label={t('Start time', 'Shuru waqt', 'شروع وقت')} value={startTime} mode="time" onChange={setStartTime} />
                </View>
                <View style={styles.timeCell}>
                  <DateTimeField label={t('End time', 'Khatam waqt', 'اختتام وقت')} value={endTime} mode="time" onChange={setEndTime} />
                </View>
              </View>
            </>
          ) : null}

          <Button
            title={editingId ? t('Update Sale', 'Tabdeel Karein', 'اپ ڈیٹ کریں') : t('Save Sale', 'Mehfooz Karein', 'محفوظ کریں')}
            onPress={saveSale}
            loading={saving}
          />
        </View>
      ) : (
        <>
          <View style={styles.topActionRow}>
            <Pressable onPress={openAddForm} style={styles.addMainBtn}>
              <Text style={styles.addMainText}>{t('+ Add Sale', '+ Nayi Bikri', '+ نئی فروخت')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setFiltersOpen(prev => !prev)}
              style={[styles.filterToggleBtn, (filtersOpen || hasFilters) && styles.filterToggleActive]}>
              <Text style={[styles.filterToggleText, (filtersOpen || hasFilters) && styles.filterToggleTextActive]}>
                {hasFilters ? t('Filters ●', 'Chhan ●', 'فلٹر ●') : t('Filters', 'Chhan', 'فلٹر')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.summaryGrid}>
            <SummaryCard label={t('Today’s Sales', 'Aaj ki Bikri', 'آج کی فروخت')} value={money(summary.today_total)} highlight />
            <SummaryCard label={t('This Month', 'Is Mahine', 'اس مہینے')} value={money(summary.month_total)} />
            <SummaryCard
              label={hasFilters ? t('Filtered Total', 'Chhan Kul', 'فلٹر کل') : t('Overall Total', 'Kul Bikri', 'کل فروخت')}
              value={money(summary.filtered_total ?? summary.overall_total)}
            />
            <SummaryCard label={t('Entries', 'Indrajaat', 'اندراجات')} value={String(summary.total_entries)} />
          </View>

          {filtersOpen ? (
            <View style={styles.panel}>
              <Text style={styles.sectionTitle}>{t('Filter by Date', 'Tareekh se Chhanein', 'تاریخ سے فلٹر کریں')}</Text>
              <View style={styles.chipRow}>
                <QuickChip label={t('Today', 'Aaj', 'آج')} onPress={() => applyQuickFilter('today')} />
                <QuickChip label={t('7 Days', '7 Din', '7 دن')} onPress={() => applyQuickFilter('7d')} />
                <QuickChip label={t('This Month', 'Is Mahine', 'اس مہینے')} onPress={() => applyQuickFilter('month')} />
                <QuickChip label={t('All', 'Sab', 'سب')} onPress={() => applyQuickFilter('all')} />
              </View>
              <DateTimeField label={t('From', 'Se', 'سے')} value={dateFrom} mode="date" onChange={setDateFrom} placeholder={t('Select start date', 'Shuru ki tareekh chunein', 'شروع کی تاریخ منتخب کریں')} />
              <DateTimeField label={t('To', 'Tak', 'تک')} value={dateTo} mode="date" onChange={setDateTo} placeholder={t('Select end date', 'Khatam ki tareekh chunein', 'اختتام کی تاریخ منتخب کریں')} />
              <View style={styles.buttonRow}>
                <View style={styles.buttonCell}>
                  <Button title={t('Apply', 'Lagayein', 'لاگو کریں')} onPress={applyCustomFilters} loading={loading} />
                </View>
                <View style={styles.buttonCell}>
                  <Button title={t('Clear', 'Saaf Karein', 'صاف کریں')} onPress={() => applyQuickFilter('all')} loading={loading} variant="secondary" />
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>{t('Recent Sales', 'Haalia Bikri', 'حالیہ فروخت')}</Text>
            {salesItems.length === 0 ? (
              <Text style={styles.helper}>
                {t(
                  'No sales recorded yet. Tap “+ Add Sale” above to start.',
                  'Abhi koi bikri darj nahi. Shuru karne ke liye upar "+ Nayi Bikri" dabayein.',
                  'ابھی کوئی فروخت درج نہیں۔ شروع کرنے کے لیے اوپر "+ نئی فروخت" دبائیں۔',
                )}
              </Text>
            ) : (
              salesItems.map(item => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.cardMain}>
                      <Text style={styles.amount}>{money(item.sales)}</Text>
                      <Text style={styles.dateText}>
                        {formatDateRange(item.start_date || item.sale_date, item.end_date || item.sale_date)}
                      </Text>
                    </View>
                    <View style={styles.cardActions}>
                      <Pressable onPress={() => openEditForm(item)} style={styles.editBtn}>
                        <Text style={styles.editBtnText}>{t('Edit', 'Tabdeel', 'ترمیم')}</Text>
                      </Pressable>
                      <Pressable onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
                        <Text style={styles.deleteBtnText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                      </Pressable>
                    </View>
                  </View>
                  {formatTimeRange(item.start_time, item.end_time) ? (
                    <Text style={styles.meta}>
                      {formatTimeRange(item.start_time, item.end_time)}
                      {item.user?.name ? ` · ${t('By', 'Az', 'از')} ${item.user.name}` : ''}
                    </Text>
                  ) : item.user?.name ? (
                    <Text style={styles.meta}>{t('By', 'Az', 'از')} {item.user.name}</Text>
                  ) : null}
                </View>
              ))
            )}
            {loadingMore ? (
              <View style={styles.loadingMoreRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingMoreText}>{t('Loading more...', 'Mazeed load ho raha hai...', 'مزید لوڈ ہو رہا ہے...')}</Text>
              </View>
            ) : page < lastPage ? (
              <Text style={styles.paginationFooter}>
                {t(
                  `Showing ${salesItems.length} of ${totalSales}`,
                  `${totalSales} mein se ${salesItems.length} dikhaye ja rahe hain`,
                  `${totalSales} میں سے ${salesItems.length} دکھائے جا رہے ہیں`,
                )}
              </Text>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

function SummaryCard({label, value, highlight = false}: {label: string; value: string; highlight?: boolean}) {
  return (
    <View style={[styles.summaryCard, highlight && styles.summaryCardHighlight]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, highlight && styles.summaryValueHighlight]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function QuickChip({label, onPress}: {label: string; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={styles.chip}>
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minHeight: 200,
    position: 'relative',
  },
  topActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  addMainBtn: {
    flex: 1,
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
  filterToggleBtn: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterToggleActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#86EFAC',
  },
  filterToggleText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  filterToggleTextActive: {
    color: colors.primary,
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
  summaryCardHighlight: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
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
  summaryValueHighlight: {
    color: '#047857',
  },
  panel: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 8,
  },
  helper: {
    color: colors.muted,
    lineHeight: 20,
  },
  linkButton: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F1F5F9',
  },
  linkText: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 13,
  },
  toggleLink: {
    paddingVertical: 8,
    marginBottom: 10,
  },
  toggleLinkText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timeCell: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonCell: {
    flex: 1,
  },
  card: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  cardMain: {
    flex: 1,
  },
  amount: {
    color: '#047857',
    fontSize: 18,
    fontWeight: '900',
  },
  dateText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 6,
  },
  editBtn: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: colors.successSoft,
  },
  editBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  deleteBtn: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteBtnText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '900',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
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
