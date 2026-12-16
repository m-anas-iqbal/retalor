import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {generateInvestorReportApi, listInvestorReportsApi} from '../api/investorReports';
import type {InvestorDailyEarning, InvestorReportSummary, Shop} from '../types/api';
import {colors} from '../theme/theme';
import {Button, Field, Message} from './FormControls';
import {DateTimeField} from './DateTimeField';
import {formatDateRange, formatDisplayDate, formatPKR} from '../utils/format';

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
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportDate, setReportDate] = useState(toIsoDate(new Date()));
  const [notes, setNotes] = useState('');
  const [reports, setReports] = useState<InvestorDailyEarning[]>([]);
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
      return `From ${formatDisplayDate(dateFrom)}`;
    }

    if (dateTo) {
      return `Until ${formatDisplayDate(dateTo)}`;
    }

    return 'All dates';
  }, [dateFrom, dateTo]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listInvestorReportsApi(token, shop.id, {
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setReports(response.data?.reports.data || []);
      setSummary(response.data?.summary || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Failed to load investor reports.');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, shop.id, token]);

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
      setSuccess(`Report generated for ${response.data!.report_date}.`);
      setReportDate(toIsoDate(new Date()));
      setNotes('');
      await load();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Failed to generate report.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>Daily Investor Report</Text>
          <Text style={styles.copy}>Sales, operating expense, investor payout, and net profit in one place.</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Daily</Text>
        </View>
      </View>

      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Generate report</Text>
        <DateTimeField label="Report date" value={reportDate} mode="date" onChange={setReportDate} placeholder="2026-06-29" />
        <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional note" />
        <Button title="Generate daily report" onPress={generate} loading={saving} />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Date filters</Text>
          <Text style={styles.filterLabel}>{rangeLabel}</Text>
        </View>

        <View style={styles.segmentRow}>
          <FilterChip label="Today" active={dateFrom === dateTo && dateFrom !== ''} onPress={() => applyQuickRange('today')} />
          <FilterChip label="7 Days" active={dateFrom === shiftDaysIso(-6) && dateTo === toIsoDate(new Date())} onPress={() => applyQuickRange('7d')} />
          <FilterChip label="This Month" active={dateFrom === startOfMonthIso() && dateTo === toIsoDate(new Date())} onPress={() => applyQuickRange('month')} />
          <FilterChip label="Clear" active={!dateFrom && !dateTo} onPress={() => applyQuickRange('clear')} />
        </View>

        <View style={styles.filterRow}>
          <DateTimeField label="From" value={dateFrom} mode="date" onChange={setDateFrom} placeholder="2026-06-01" />
          <DateTimeField label="To" value={dateTo} mode="date" onChange={setDateTo} placeholder="2026-06-30" />
        </View>

        <View style={styles.actionRow}>
          <View style={styles.actionGrow}>
            <Button title="Apply filters" onPress={load} loading={loading} variant="secondary" />
          </View>
          <View style={styles.actionGrow}>
            <Button title="Reset" onPress={() => applyQuickRange('clear')} variant="secondary" />
          </View>
        </View>
      </View>

      {summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.summaryGrid}>
            <MetricCard label="Reports" value={String(summary.total_reports)} accent={colors.primary} />
            <MetricCard label="Sales" value={currency(summary.total_sales)} accent={colors.amber} />
            <MetricCard label="Operating" value={currency(summary.operating_expenses)} accent="#0F766E" />
            <MetricCard label="Investor" value={currency(summary.investor_expenses)} accent="#7C3AED" />
            <MetricCard label="Before payout" value={currency(summary.profit_before_investor_payout)} accent="#2563EB" />
            <MetricCard label="Total exp" value={currency(summary.total_expenses)} accent="#DC2626" />
            <MetricCard label="Net profit" value={currency(summary.total_net_profit)} accent={colors.primaryDark} />
            <MetricCard label="Payout" value={currency(summary.total_payout)} accent="#EA580C" />
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Reports</Text>
          <Text style={styles.filterLabel}>{reports.length} items</Text>
        </View>

        <View style={styles.list}>
          {reports.length ? reports.map(item => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.rowTitleWrap}>
                  <Text style={styles.rowTitle}>{item.investor?.name || 'Investor'}</Text>
                  <Text style={styles.rowMeta}>{formatDisplayDate(item.report_date)}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.statsLine}>
                <StatPill label="Sales" value={currency(item.total_sales)} />
                <StatPill label="Net" value={currency(item.net_profit)} tone="success" />
                <StatPill label="Payout" value={currency(item.payout_amount)} tone="warn" />
              </View>

              <View style={styles.detailGrid}>
                <DetailLine label="Operating exp" value={currency(item.operating_expenses)} />
                <DetailLine label="Investor exp" value={currency(item.investor_expenses)} />
                <DetailLine label="Before payout" value={currency(item.profit_before_investor_payout)} />
                <DetailLine label="Total exp" value={currency(item.total_expenses)} />
              </View>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>{item.payout_type === 'percentage' ? `${item.payout_value}% share` : `Fixed ${currency(item.payout_value)}`}</Text>
                {item.notes ? <Text style={styles.footerText}>{item.notes}</Text> : null}
              </View>
            </View>
          )) : (
            <Text style={styles.empty}>No investor reports found for this range.</Text>
          )}
        </View>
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
});
