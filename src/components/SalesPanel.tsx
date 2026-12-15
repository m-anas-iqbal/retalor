import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {createSaleApi, listSalesApi} from '../api/sales';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {colors} from '../theme/theme';
import type {Sale, SaleSummary, Shop} from '../types/api';

type Props = {
  token: string;
  shop: Shop;
};

type SalesView = 'list' | 'form';
type PickerTarget = 'saleDate' | 'startTime' | 'endTime' | 'dateFrom' | 'dateTo' | null;

type PickerMode = 'date' | 'time';

const emptySummary: SaleSummary = {
  today_total: 0,
  month_total: 0,
  overall_total: 0,
  filtered_total: 0,
  total_entries: 0,
};

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
}

function formatTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function parseTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  return date;
}

export function SalesPanel({token, shop}: Props) {
  const [view, setView] = useState<SalesView>('list');
  const [salesItems, setSalesItems] = useState<Sale[]>([]);
  const [summary, setSummary] = useState<SaleSummary>(emptySummary);
  const [saleDate, setSaleDate] = useState(formatDate(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [sales, setSales] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [pickerMode, setPickerMode] = useState<PickerMode>('date');
  const [androidPickerVisible, setAndroidPickerVisible] = useState(false);

  const hasFilters = useMemo(() => Boolean(dateFrom || dateTo), [dateFrom, dateTo]);

  const refresh = useCallback(async (filters?: {date_from?: string; date_to?: string}) => {
    setLoading(true);
    setError('');

    try {
      const response = await listSalesApi(token, shop.id, filters);
      setSalesItems(response.data?.sales.data || []);
      setSummary(response.data?.summary || emptySummary);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Sales load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function openPicker(target: PickerTarget, mode: PickerMode) {
    setPickerTarget(target);
    setPickerMode(mode);

    if (Platform.OS === 'android') {
      setAndroidPickerVisible(true);
    }
  }

  function closePicker() {
    setAndroidPickerVisible(false);
    setPickerTarget(null);
  }

  function handlePickedDate(nextDate: Date) {
    if (pickerTarget === 'saleDate') {
      setSaleDate(formatDate(nextDate));
    }

    if (pickerTarget === 'dateFrom') {
      setDateFrom(formatDate(nextDate));
    }

    if (pickerTarget === 'dateTo') {
      setDateTo(formatDate(nextDate));
    }
  }

  function handlePickedTime(nextTime: Date) {
    if (pickerTarget === 'startTime') {
      setStartTime(formatTime(nextTime));
    }

    if (pickerTarget === 'endTime') {
      setEndTime(formatTime(nextTime));
    }
  }

  function onPickerChange(_event: DateTimePickerEvent, selectedDate?: Date) {
    if (!selectedDate) {
      if (Platform.OS === 'android') {
        closePicker();
      }
      return;
    }

    if (pickerMode === 'date') {
      handlePickedDate(selectedDate);
    } else {
      handlePickedTime(selectedDate);
    }

    if (Platform.OS === 'android') {
      closePicker();
    }
  }

  async function addSale() {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await createSaleApi(token, shop.id, {
        sale_date: saleDate,
        start_time: startTime,
        end_time: endTime,
        sales: Number(sales),
      });
      setSales('');
      setMessage('Sale added.');
      setView('list');
      await refresh({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Sale create failed.');
    } finally {
      setLoading(false);
    }
  }

  async function applyFilters() {
    setMessage('');
    await refresh({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    });
  }

  async function clearFilters() {
    setDateFrom('');
    setDateTo('');
    setMessage('');
    await refresh();
  }

  function openAddForm() {
    setError('');
    setMessage('');
    setView('form');
  }

  function backToList() {
    setView('list');
  }

  const pickerValue = pickerMode === 'date'
    ? parseDate(pickerTarget === 'dateFrom' ? (dateFrom || saleDate) : pickerTarget === 'dateTo' ? (dateTo || saleDate) : saleDate)
    : parseTime(pickerTarget === 'startTime' ? startTime : endTime);

  return (
    <View style={styles.container}>
      {loading && salesItems.length === 0 ? <LoadingOverlay text="Loading sales" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <Text style={styles.panelTitle}>Add Sale</Text>
            <Pressable onPress={backToList} style={styles.linkButton}>
              <Text style={styles.linkText}>Back</Text>
            </Pressable>
          </View>
          <PickerField label="Date" value={saleDate} onPress={() => openPicker('saleDate', 'date')} />
          <PickerField label="Start time" value={startTime} onPress={() => openPicker('startTime', 'time')} />
          <PickerField label="End time" value={endTime} onPress={() => openPicker('endTime', 'time')} />
          <Field label="Sales" value={sales} onChangeText={setSales} placeholder="5000" keyboardType="decimal-pad" />
          <Button title="Save Sale" onPress={addSale} loading={loading} />
        </View>
      ) : (
        <>
          <View style={styles.summaryGrid}>
            <SummaryCard label="Today" value={money(summary.today_total)} />
            <SummaryCard label="This Month" value={money(summary.month_total)} />
            <SummaryCard label="Filtered" value={money(summary.filtered_total ?? summary.overall_total)} />
            <SummaryCard label="Entries" value={String(summary.total_entries)} />
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeaderRow}>
              <Text style={styles.panelTitle}>Sale Report Filters</Text>
              <Pressable onPress={openAddForm} style={styles.primarySmallButton}>
                <Text style={styles.primarySmallText}>Add</Text>
              </Pressable>
            </View>
            <PickerField label="Date from" value={dateFrom || 'Select date'} onPress={() => openPicker('dateFrom', 'date')} />
            <PickerField label="Date to" value={dateTo || 'Select date'} onPress={() => openPicker('dateTo', 'date')} />
            <View style={styles.buttonRow}>
              <View style={styles.buttonCell}>
                <Button title="Apply Filters" onPress={applyFilters} loading={loading} />
              </View>
              <View style={styles.buttonCell}>
                <Button title="Clear" onPress={clearFilters} loading={loading} variant="secondary" />
              </View>
            </View>
            {hasFilters ? <Text style={styles.helper}>Filtered results are active.</Text> : null}
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Daily / Hourly Sales</Text>
            {salesItems.length === 0 ? (
              <Text style={styles.helper}>No sales found for the selected range.</Text>
            ) : (
              salesItems.map(item => (
                <View key={item.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.name}>{item.sale_date}</Text>
                    <Text style={styles.amount}>{money(item.sales)}</Text>
                  </View>
                  <Text style={styles.meta}>Time {item.start_time} - {item.end_time}</Text>
                  <Text style={styles.meta}>Added by {item.user?.name || 'User'}</Text>
                </View>
              ))
            )}
          </View>
        </>
      )}

      {Platform.OS === 'android' ? (
        <Modal visible={androidPickerVisible && pickerTarget !== null} transparent animationType="fade" onRequestClose={closePicker}>
          <Pressable style={styles.pickerBackdrop} onPress={closePicker}>
            <Pressable style={styles.pickerSheet} onPress={() => undefined}>
              <Text style={styles.pickerTitle}>{pickerTarget === 'saleDate' || pickerTarget === 'dateFrom' || pickerTarget === 'dateTo' ? 'Select date' : 'Select time'}</Text>
              <DateTimePicker
                value={pickerValue}
                mode={pickerMode}
                display={pickerMode === 'date' ? 'calendar' : 'clock'}
                onChange={onPickerChange}
              />
              <Pressable onPress={closePicker} style={styles.pickerClose}>
                <Text style={styles.pickerCloseText}>Close</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : pickerTarget !== null ? (
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          display="default"
          onChange={onPickerChange}
        />
      ) : null}
    </View>
  );
}

function SummaryCard({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function PickerField({label, value, onPress}: {label: string; value: string; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={styles.pickerField}>
      <Text style={styles.pickerLabel}>{label}</Text>
      <Text style={[styles.pickerValue, !value && styles.pickerPlaceholder]}>{value}</Text>
    </Pressable>
  );
}

function money(value: number | string) {
  return Number(value || 0).toLocaleString('en-US', {maximumFractionDigits: 0});
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    minHeight: 220,
    position: 'relative',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryCard: {
    width: '48%',
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  summaryValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  panel: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 10,
  },
  helper: {
    color: colors.muted,
    marginBottom: 12,
    lineHeight: 20,
  },
  linkButton: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: colors.successSoft,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '900',
  },
  primarySmallButton: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.primary,
  },
  primarySmallText: {
    color: '#FFFFFF',
    fontWeight: '900',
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
  name: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
  },
  amount: {
    color: colors.primary,
    fontWeight: '900',
  },
  meta: {
    color: colors.muted,
    marginTop: 6,
    lineHeight: 19,
  },
  pickerField: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  pickerLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  pickerValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  pickerPlaceholder: {
    color: '#94A3B8',
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.44)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  pickerSheet: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  pickerTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
  },
  pickerClose: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  pickerCloseText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
