import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {generateInvestorReportApi, listInvestorReportsApi} from '../api/investorReports';
import type {InvestorDailyEarning, InvestorReportSummary, Shop} from '../types/api';
import {colors} from '../theme/theme';
import {Button, Field, Message} from './FormControls';
import {DateTimeField} from './DateTimeField';
import {useOnScrollEnd} from './PageShell';
import {formatDateRange, formatDisplayDate, formatPKR} from '../utils/format';
import {useLang} from '../utils/i18n';

type Props = {
  token: string;
  shop: Shop;
};

type QuickRange = 'today' | '7d' | 'month' | 'clear';

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfMonthIso(): string {
  const date = new Date();
  date.setDate(1);
  return toIsoDate(date);
}

function shiftDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

function currency(value: unknown): string {
  return formatPKR(value as number | string | null | undefined);
}

export function InvestorReportPanel({token, shop}: Props) {
  const {t} = useLang();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportDate, setReportDate] = useState(toIsoDate(new Date()));
  const [notes, setNotes] = useState('');
  const [reports, setReports] = useState<InvestorDailyEarning[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalReports, setTotalReports] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState<InvestorReportSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const rangeLabel = useMemo(() => {
    if (dateFrom && dateTo) {
      return formatDateRange(dateFrom, dateTo);
    }

    if (dateFrom) {
      return `${t('From', 'Az', 'از')} ${formatDisplayDate(dateFrom)}`;
    }

    if (dateTo) {
      return `${t('Until', 'Tak', 'تک')} ${formatDisplayDate(dateTo)}`;
    }

    return t('All dates', 'Tamam tareekhein', 'تمام تاریخیں');
  }, [dateFrom, dateTo, t]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listInvestorReportsApi(token, shop.id, {
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const paginated = response.data?.reports;
      setReports(paginated?.data || []);
      setPage(paginated?.current_page || 1);
      setLastPage(paginated?.last_page || 1);
      setTotalReports(paginated?.total || paginated?.data?.length || 0);
      setSummary(response.data?.summary || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Failed to load investor reports.', 'Hissedar hisaab nahi khul saka.', 'سرمایہ کار رپورٹس لوڈ نہیں ہو سکیں۔'));
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, shop.id, t, token]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const response = await listInvestorReportsApi(
        token,
        shop.id,
        {
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page: nextPage,
        } as {date_from?: string; date_to?: string},
      );
      const paginated = response.data?.reports;
      const nextItems = paginated?.data || [];
      setReports(prev => {
        const ids = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !ids.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalReports(paginated?.total || totalReports);
    } catch {
      // Ignore silent pagination errors
    } finally {
      setLoadingMore(false);
    }
  }, [dateFrom, dateTo, lastPage, loading, loadingMore, page, shop.id, token, totalReports]);

  useOnScrollEnd(loadMore);

  useEffect(() => {
    load();
  }, [load]);

  function applyQuickRange(range: QuickRange) {
    setError('');
    setSuccess('');

    if (range === 'today') {
      const today = toIsoDate(new Date());
      setDateFrom(today);
      setDateTo(today);
      return;
    }

    if (range === '7d') {
      setDateFrom(shiftDaysIso(-6));
      setDateTo(toIsoDate(new Date()));
      return;
    }

    if (range === 'month') {
      setDateFrom(startOfMonthIso());
      setDateTo(toIsoDate(new Date()));
      return;
    }

    setDateFrom('');
    setDateTo('');
  }

  async function generate() {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await generateInvestorReportApi(token, shop.id, {
        report_date: reportDate,
        notes: notes || undefined,
      });
      setSuccess(t(`Report generated for ${response.data!.report_date}.`, `${response.data!.report_date} ka hisaab tayyar ho gaya.`, `${response.data!.report_date} کی رپورٹ تیار ہو گئی۔`));
      setReportDate(toIsoDate(new Date()));
      setNotes('');
      await load();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Failed to generate report.', 'Hisaab tayyar nahi ho saka.', 'رپورٹ تیار نہیں ہو سکی۔'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>{t('Daily Investor Report', 'Rozana Hissedar Hisaab', 'روزانہ سرمایہ کار رپورٹ')}</Text>
          <Text style={styles.copy}>{t('Sales, operating expense, investor payout, and net profit in one place.', 'Bikri, kharcha, hissedar ka hissa aur saaf munafa aik jagah.', 'فروخت، اخراجات، سرمایہ کار کا حصہ اور خالص منافع ایک جگہ۔')}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('Daily', 'Rozana', 'روزانہ')}</Text>
        </View>
      </View>

      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('Generate Report', 'Hisaab Tayyar Karein', 'رپورٹ تیار کریں')}</Text>
        <DateTimeField label={t('Report Date', 'Tareekh', 'رپورٹ کی تاریخ')} value={reportDate} mode="date" onChange={setReportDate} placeholder="2026-06-29" />
        <Field label={t('Notes', 'Tafseel', 'نوٹس')} value={notes} onChangeText={setNotes} placeholder={t('Optional note', 'Ikhtiyari tafseel', 'اختیاری نوٹ')} />
        <Button title={t('Generate Daily Report', 'Rozana Hisaab Banayein', 'روزانہ رپورٹ تیار کریں')} onPress={generate} loading={saving} />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('Date Filters', 'Tareekh ka Chunaav', 'تاریخ کے فلٹرز')}</Text>
          <Text style={styles.filterLabel}>{rangeLabel}</Text>
        </View>

        <View style={styles.segmentRow}>
          <FilterChip label={t('Today', 'Aaj', 'آج')} active={dateFrom === dateTo && dateFrom !== ''} onPress={() => applyQuickRange('today')} />
          <FilterChip label={t('7 Days', '7 Din', '7 دن')} active={dateFrom === shiftDaysIso(-6) && dateTo === toIsoDate(new Date())} onPress={() => applyQuickRange('7d')} />
          <FilterChip label={t('This Month', 'Is Mahine', 'اس ماہ')} active={dateFrom === startOfMonthIso() && dateTo === toIsoDate(new Date())} onPress={() => applyQuickRange('month')} />
          <FilterChip label={t('Clear', 'Saaf Karein', 'صاف کریں')} active={!dateFrom && !dateTo} onPress={() => applyQuickRange('clear')} />
        </View>

        <View style={styles.filterRow}>
          <DateTimeField label={t('From', 'Shuru', 'شروع')} value={dateFrom} mode="date" onChange={setDateFrom} placeholder="2026-06-01" />
          <DateTimeField label={t('To', 'Aakhir', 'اختتام')} value={dateTo} mode="date" onChange={setDateTo} placeholder="2026-06-30" />
        </View>

        <View style={styles.actionRow}>
          <View style={styles.actionGrow}>
            <Button title={t('Apply Filters', 'Talaash Karein', 'فلٹر لگائیں')} onPress={load} loading={loading} variant="secondary" />
          </View>
          <View style={styles.actionGrow}>
            <Button title={t('Reset', 'Dobara Tarteeb', 'دوبارہ ترتیب')} onPress={() => applyQuickRange('clear')} variant="secondary" />
          </View>
        </View>
      </View>

      {summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('Overview', 'Khulasa', 'خلاصہ')}</Text>
          <View style={styles.summaryGrid}>
            <MetricCard label={t('Reports', 'Hisaab', 'رپورٹس')} value={String(summary.total_reports)} accent={colors.primary} />
            <MetricCard label={t('Sales', 'Bikri', 'فروخت')} value={currency(summary.total_sales)} accent={colors.amber} />
            <MetricCard label={t('Operating', 'Dukaan Kharcha', 'کاروباری خرچ')} value={currency(summary.operating_expenses)} accent="#0F766E" />
            <MetricCard label={t('Investor', 'Hissedar Kharcha', 'سرمایہ کار خرچ')} value={currency(summary.investor_expenses)} accent="#7C3AED" />
            <MetricCard label={t('Before Payout', 'Hisse se Pehle', 'حصے سے پہلے')} value={currency(summary.profit_before_investor_payout)} accent="#2563EB" />
            <MetricCard label={t('Total Expenses', 'Kul Kharcha', 'کل اخراجات')} value={currency(summary.total_expenses)} accent="#DC2626" />
            <MetricCard label={t('Net Profit', 'Saaf Munafa', 'خالص منافع')} value={currency(summary.total_net_profit)} accent={colors.primaryDark} />
            <MetricCard label={t('Payout', 'Adayegi', 'ادائیگی')} value={currency(summary.total_payout)} accent="#EA580C" />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('Reports', 'Hisaab', 'رپورٹس')}</Text>
          <Text style={styles.filterLabel}>
            {reports.length} / {totalReports || reports.length}
          </Text>
        </View>

        <View style={styles.list}>
          {reports.length ? reports.map(item => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.rowTitleWrap}>
                  <Text style={styles.rowTitle}>{item.investor?.name || t('Investor', 'Hissedar', 'سرمایہ کار')}</Text>
                  <Text style={styles.rowMeta}>{formatDisplayDate(item.report_date)}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.statsLine}>
                <StatPill label={t('Sales', 'Bikri', 'فروخت')} value={currency(item.total_sales)} />
                <StatPill label={t('Net Profit', 'Saaf Munafa', 'خالص منافع')} value={currency(item.net_profit)} tone="success" />
                <StatPill label={t('Payout', 'Hissa', 'حصہ')} value={currency(item.payout_amount)} tone="warn" />
              </View>

              <View style={styles.detailGrid}>
                <DetailLine label={t('Operating Expense', 'Dukaan Kharcha', 'کاروباری خرچ')} value={currency(item.operating_expenses)} />
                <DetailLine label={t('Investor Expense', 'Hissedar Kharcha', 'سرمایہ کار خرچ')} value={currency(item.investor_expenses)} />
                <DetailLine label={t('Before Payout', 'Hisse se Pehle', 'حصے سے پہلے')} value={currency(item.profit_before_investor_payout)} />
                <DetailLine label={t('Total Expenses', 'Kul Kharcha', 'کل اخراجات')} value={currency(item.total_expenses)} />
              </View>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>
                  {item.payout_type === 'percentage'
                    ? t(`${item.payout_value}% share`, `${item.payout_value}% hissa`, `${item.payout_value}% حصہ`)
                    : t(`Fixed ${currency(item.payout_value)}`, `Muqarrar ${currency(item.payout_value)}`, `مقررہ ${currency(item.payout_value)}`)}
                </Text>
                {item.notes ? <Text style={styles.footerText}>{item.notes}</Text> : null}
              </View>
            </View>
          )) : (
            <Text style={styles.empty}>{t('No investor reports found for this range.', 'Is tareekh mein koi hissedar hisaab nahi mila.', 'اس تاریخ میں کوئی سرمایہ کار رپورٹ نہیں ملی۔')}</Text>
          )}
        </View>
        {loadingMore ? (
          <Text style={styles.loadingMore}>{t('Loading more reports...', 'Mazeed hisaab aa raha hai...', 'مزید رپورٹس لوڈ ہو رہی ہیں...')}</Text>
        ) : null}
      </View>
    </View>
  );
}

function FilterChip({label, active, onPress}: {label: string; active: boolean; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function MetricCard({label, value, accent}: {label: string; value: string; accent: string}) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricAccent, {backgroundColor: accent}]} />
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function StatPill({label, value, tone = 'default'}: {label: string; value: string; tone?: 'default' | 'success' | 'warn'}) {
  return (
    <View style={[styles.statPill, tone === 'success' && styles.statPillSuccess, tone === 'warn' && styles.statPillWarn]}>
      <Text style={styles.statPillLabel}>{label}</Text>
      <Text style={styles.statPillValue}>{value}</Text>
    </View>
  );
}

function DetailLine({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.detailLine}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 4,
  },
  copy: {
    color: colors.muted,
    lineHeight: 20,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  badgeText: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 12,
  },
  section: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  filterLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 12,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  filterRow: {
    gap: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionGrow: {
    flex: 1,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    width: '48%',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    overflow: 'hidden',
  },
  metricAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: 3,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginTop: 8,
    lineHeight: 20,
  },
  list: {
    gap: 10,
  },
  row: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    alignItems: 'flex-start',
  },
  rowTitleWrap: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.text,
    fontWeight: '900',
    fontSize: 15,
  },
  rowMeta: {
    color: colors.muted,
    fontWeight: '700',
    fontSize: 12,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#EFF6FF',
  },
  statusText: {
    color: '#1D4ED8',
    fontWeight: '900',
    fontSize: 12,
    textTransform: 'capitalize',
  },
  statsLine: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  statPill: {
    flexGrow: 1,
    minWidth: '30%',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statPillSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: '#A7F3D0',
  },
  statPillWarn: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  statPillLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  statPillValue: {
    color: colors.text,
    marginTop: 4,
    fontWeight: '900',
    fontSize: 13,
  },
  detailGrid: {
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  detailValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '900',
  },
  footerRow: {
    gap: 6,
  },
  footerText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  empty: {
    color: colors.muted,
  },
  loadingMore: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 10,
  },
});
