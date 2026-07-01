import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {createExpenseApi, createExpenseTypeApi, listExpensesApi, listExpenseTypesApi} from '../api/expenses';
import {Button, Field, Message} from './FormControls';
import {DateTimeField} from './DateTimeField';
import {FormTabs} from './FormTabs';
import {LoadingOverlay} from './Loader';
import {SelectField} from './SelectField';
import {colors} from '../theme/theme';
import type {Expense, ExpenseSummary, ExpenseType, Shop} from '../types/api';

type Props = {
  token: string;
  shop: Shop;
};

const emptySummary: ExpenseSummary = {
  today_total: 0,
  month_total: 0,
  overall_total: 0,
  total_entries: 0,
};

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function ExpensePanel({token, shop}: Props) {
  const [types, setTypes] = useState<ExpenseType[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary>(emptySummary);
  const [typeName, setTypeName] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(formatDate(new Date()));
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'type' | 'expense'>('expense');

  const selectedType = useMemo(
    () => types.find(type => String(type.id) === selectedTypeId) || null,
    [selectedTypeId, types],
  );

  const typeOptions = useMemo(
    () => [
      {label: 'General', value: '', hint: 'No expense type'},
      ...types.map(type => ({label: type.name, value: String(type.id), hint: `ID ${type.id}`})),
    ],
    [types],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [typesResponse, expensesResponse] = await Promise.all([
        listExpenseTypesApi(token, shop.id),
        listExpensesApi(token, shop.id),
      ]);
      const nextTypes = typesResponse.data?.expense_types.data || [];
      setTypes(nextTypes);
      setExpenses(expensesResponse.data?.expenses.data || []);
      setSummary(expensesResponse.data?.summary || emptySummary);
      setSelectedTypeId(prev => prev || (nextTypes[0] ? String(nextTypes[0].id) : ''));
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Expense load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addType() {
    if (!typeName.trim()) {
      setError('Expense type name is required.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await createExpenseTypeApi(token, shop.id, {name: typeName});
      const createdType = response.data!.expense_type;
      setTypeName('');
      setSelectedTypeId(String(createdType.id));
      setActiveTab('expense');
      setMessage('Expense type added.');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Expense type create failed.');
    } finally {
      setLoading(false);
    }
  }

  async function addExpense() {
    if (!amount || Number(amount) <= 0) {
      setError('Amount is required.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await createExpenseApi(token, shop.id, {
        expense_type_id: selectedTypeId ? Number(selectedTypeId) : undefined,
        amount: Number(amount),
        expense_date: expenseDate,
        description: description || undefined,
      });
      setAmount('');
      setExpenseDate(formatDate(new Date()));
      setDescription('');
      setMessage('Expense added.');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Expense create failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {loading && expenses.length === 0 ? <LoadingOverlay text="Loading expenses" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.summaryGrid}>
        <SummaryCard label="Today" value={money(summary.today_total)} />
        <SummaryCard label="This Month" value={money(summary.month_total)} />
        <SummaryCard label="Overall" value={money(summary.overall_total)} />
        <SummaryCard label="Entries" value={String(summary.total_entries)} />
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Expense Setup</Text>
        <Text style={styles.helper}>Switch between type creation and daily expense entry.</Text>
        <FormTabs
          items={[
            {key: 'expense', label: 'Add Expense', hint: 'Daily entry'},
            {key: 'type', label: 'Expense Type', hint: 'Create type'},
          ]}
          activeKey={activeTab}
          onChange={key => setActiveTab(key as 'type' | 'expense')}
        />

        {activeTab === 'type' ? (
          <View style={styles.formBlock}>
            <Field label="New type" value={typeName} onChangeText={setTypeName} placeholder="Electricity Bill" />
            <Button title="Save Expense Type" onPress={addType} loading={loading} />
          </View>
        ) : null}

        {activeTab === 'expense' ? (
          <View style={styles.formBlock}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.sectionTitle}>Selected Type</Text>
                <Text style={styles.helperSmall}>{selectedType ? selectedType.name : 'General'}</Text>
              </View>
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>{selectedType ? selectedType.name : 'General'}</Text>
              </View>
            </View>

            <SelectField
              label="Expense Type"
              placeholder="Choose expense type"
              value={selectedTypeId}
              options={typeOptions}
              onChange={setSelectedTypeId}
              emptyLabel="No expense types available"
            />

            <Field label="Amount" value={amount} onChangeText={setAmount} placeholder="2500" keyboardType="decimal-pad" />
            <DateTimeField label="Expense date" value={expenseDate} mode="date" onChange={setExpenseDate} placeholder="YYYY-MM-DD" />
            <Field label="Description" value={description} onChangeText={setDescription} placeholder="Optional note" />
            <Button title="Save Expense" onPress={addExpense} loading={loading} />
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Expense Report</Text>
        {expenses.length === 0 ? (
          <Text style={styles.helper}>No expenses added yet.</Text>
        ) : (
          expenses.map(expense => (
            <View key={expense.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{expense.type?.name || 'General Expense'}</Text>
                <Text style={styles.amount}>{money(expense.amount)}</Text>
              </View>
              <Text style={styles.meta}>Date {expense.expense_date}</Text>
              <Text style={styles.meta}>Added by {expense.user?.name || 'User'}</Text>
              {expense.description ? <Text style={styles.meta}>Note {expense.description}</Text> : null}
            </View>
          ))
        )}
      </View>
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
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },
  helper: {
    color: colors.muted,
    marginBottom: 12,
    lineHeight: 20,
  },
  helperSmall: {
    color: colors.muted,
    lineHeight: 18,
  },
  formBlock: {
    marginTop: 12,
  },
  typeBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  typeBadgeText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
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
});
