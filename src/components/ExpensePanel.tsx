import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {
  createExpenseApi,
  createExpenseTypeApi,
  deleteExpenseApi,
  listExpensesApi,
  listExpenseTypesApi,
  updateExpenseApi,
} from '../api/expenses';
import {Button, Field, Message} from './FormControls';
import {DateTimeField} from './DateTimeField';
import {LoadingOverlay} from './Loader';
import {SelectField} from './SelectField';
import {colors} from '../theme/theme';
import type {Expense, ExpenseSummary, ExpenseType, Shop} from '../types/api';
import {formatDisplayDate, formatPKR} from '../utils/format';
import {enqueueOfflineAction, isOfflineNetworkError} from '../utils/offlineQueue';

type Props = {
  token: string;
  shop: Shop;
};

type ExpenseView = 'list' | 'form' | 'type';

const emptySummary: ExpenseSummary = {
  today_total: 0,
  month_total: 0,
  overall_total: 0,
  total_entries: 0,
};

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function money(value: number | string) {
  return formatPKR(value);
}

export function ExpensePanel({token, shop}: Props) {
  const [view, setView] = useState<ExpenseView>('list');
  const [types, setTypes] = useState<ExpenseType[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [summary, setSummary] = useState<ExpenseSummary>(emptySummary);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [typeName, setTypeName] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(formatLocalDate(new Date()));
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const typeOptions = useMemo(
    () => [
      {label: 'General Expense', value: ''},
      ...types.map(type => ({label: type.name, value: String(type.id)})),
    ],
    [types],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [typesResponse, expensesResponse] = await Promise.all([
        listExpenseTypesApi(token, shop.id),
        listExpensesApi(token, shop.id, {page: 1}),
      ]);
      const nextTypes = typesResponse.data?.expense_types.data || [];
      const paginated = expensesResponse.data?.expenses;
      setTypes(nextTypes);
      setExpenses(paginated?.data || []);
      setPage(paginated?.current_page || 1);
      setLastPage(paginated?.last_page || 1);
      setTotalExpenses(paginated?.total || paginated?.data?.length || 0);
      setSummary(expensesResponse.data?.summary || emptySummary);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Expense load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  async function loadMoreExpenses() {
    if (loadingMore || page >= lastPage) {
      return;
    }

    setLoadingMore(true);
    setError('');
    try {
      const nextPage = page + 1;
      const expensesResponse = await listExpensesApi(token, shop.id, {page: nextPage});
      const paginated = expensesResponse.data?.expenses;
      const nextItems = paginated?.data || [];
      setExpenses(prev => {
        const existingIds = new Set(prev.map(item => item.id));
        return [...prev, ...nextItems.filter(item => !existingIds.has(item.id))];
      });
      setPage(paginated?.current_page || nextPage);
      setLastPage(paginated?.last_page || lastPage);
      setTotalExpenses(paginated?.total || totalExpenses);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load more expenses.');
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [refresh]);

  function openAddExpense() {
    setEditingId(null);
    setSelectedTypeId('');
    setAmount('');
    setExpenseDate(formatLocalDate(new Date()));
    setDescription('');
    setError('');
    setMessage('');
    setView('form');
  }

  function openEditExpense(expense: Expense) {
    setEditingId(expense.id);
    setSelectedTypeId(expense.expense_type_id ? String(expense.expense_type_id) : '');
    setAmount(String(expense.amount || ''));
    setExpenseDate(expense.expense_date || formatLocalDate(new Date()));
    setDescription(expense.description || '');
    setError('');
    setMessage('');
    setView('form');
  }

  function openAddType() {
    setTypeName('');
    setError('');
    setMessage('');
    setView('type');
  }

  async function saveType() {
    if (!typeName.trim()) {
      setError('Enter an expense category name.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await createExpenseTypeApi(token, shop.id, {name: typeName.trim()});
      const createdType = response.data!.expense_type;
      setTypeName('');
      setSelectedTypeId(String(createdType.id));
      setMessage(`Category "${createdType.name}" added.`);
      setView('form');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not save category.');
    } finally {
      setSaving(false);
    }
  }

  async function saveExpense() {
    const amountNum = Number(amount);
    if (!amount.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Enter a valid expense amount.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      expense_type_id: selectedTypeId ? Number(selectedTypeId) : undefined,
      amount: amountNum,
      expense_date: expenseDate,
      description: description.trim() || undefined,
    };

    try {
      if (editingId) {
        await updateExpenseApi(token, shop.id, editingId, payload);
        setMessage('Expense updated.');
      } else {
        await createExpenseApi(token, shop.id, payload);
        setMessage('Expense saved.');
      }

      setEditingId(null);
      setAmount('');
      setDescription('');
      setExpenseDate(formatLocalDate(new Date()));
      setView('list');
      await refresh();
    } catch (exception) {
      if (!editingId && isOfflineNetworkError(exception)) {
        await enqueueOfflineAction({kind: 'expense', shopId: shop.id, payload});
        setAmount('');
        setDescription('');
        setExpenseDate(formatLocalDate(new Date()));
        setView('list');
        setMessage('Saved offline — tap Sync when internet returns.');
      } else {
        setError(exception instanceof Error ? exception.message : 'Could not save expense.');
      }
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(expense: Expense) {
    Alert.alert(
      'Delete Expense',
      `Delete ${expense.type?.name || 'General Expense'} of ${money(expense.amount)}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            setError('');
            setMessage('');
            try {
              await deleteExpenseApi(token, shop.id, expense.id);
              setMessage('Expense deleted.');
              await refresh();
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : 'Could not delete expense.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      {loading && expenses.length === 0 ? <LoadingOverlay text="Loading expenses" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'type' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <Text style={styles.panelTitle}>New Expense Category</Text>
            <Pressable onPress={() => setView('form')} style={styles.linkButton}>
              <Text style={styles.linkText}>Back</Text>
            </Pressable>
          </View>
          <Field
            label="Category Name"
            value={typeName}
            onChangeText={setTypeName}
            placeholder="e.g. Electricity Bill, Rent, Tea"
            autoFocus
          />
          <Button title="Save Category" onPress={saveType} loading={saving} />
        </View>
      ) : view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>{editingId ? 'Edit Expense' : 'Add Expense'}</Text>
              <Text style={styles.shopBadge}>For: {shop.name}</Text>
            </View>
            <Pressable onPress={() => setView('list')} style={styles.linkButton}>
              <Text style={styles.linkText}>Cancel</Text>
            </Pressable>
          </View>

          <Field
            label="Amount (Rs)"
            value={amount}
            onChangeText={setAmount}
            placeholder="e.g. 2500"
            keyboardType="decimal-pad"
            autoFocus={!editingId}
          />

          <View style={styles.categoryHeader}>
            <Text style={styles.fieldLabel}>Category</Text>
            <Pressable onPress={openAddType}>
              <Text style={styles.newCategoryLink}>+ New Category</Text>
            </Pressable>
          </View>
          <SelectField
            label=""
            placeholder="Choose category"
            value={selectedTypeId}
            options={typeOptions}
            onChange={setSelectedTypeId}
            emptyLabel="No categories yet"
          />

          <DateTimeField
            label="Date"
            value={expenseDate}
            mode="date"
            onChange={setExpenseDate}
            placeholder="YYYY-MM-DD"
          />

          <Field
            label="Note (Optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Shop electricity bill"
          />

          <Button title={editingId ? 'Update Expense' : 'Save Expense'} onPress={saveExpense} loading={saving} />
        </View>
      ) : (
        <>
          <View style={styles.topActionRow}>
            <Pressable onPress={openAddExpense} style={styles.addExpenseBtn}>
              <Text style={styles.addExpenseText}>+ Add Expense</Text>
            </Pressable>
            <Pressable onPress={openAddType} style={styles.newTypeBtn}>
              <Text style={styles.newTypeText}>+ Category</Text>
            </Pressable>
          </View>

          <View style={styles.summaryGrid}>
            <SummaryCard label="Today’s Expenses" value={money(summary.today_total)} danger />
            <SummaryCard label="This Month" value={money(summary.month_total)} danger />
            <SummaryCard label="Overall" value={money(summary.overall_total)} />
            <SummaryCard label="Entries" value={String(summary.total_entries)} />
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Recent Expenses</Text>
            {expenses.length === 0 ? (
              <Text style={styles.helper}>No expenses recorded yet. Tap “+ Add Expense” above to start.</Text>
            ) : (
              expenses.map(expense => (
                <View key={expense.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.cardMain}>
                      <Text style={styles.amount}>{money(expense.amount)}</Text>
                      <View style={styles.typePill}>
                        <Text style={styles.typePillText}>{expense.type?.name || 'General Expense'}</Text>
                      </View>
                    </View>
                    <View style={styles.cardActions}>
                      <Pressable onPress={() => openEditExpense(expense)} style={styles.editBtn}>
                        <Text style={styles.editBtnText}>Edit</Text>
                      </Pressable>
                      <Pressable onPress={() => confirmDelete(expense)} style={styles.deleteBtn}>
                        <Text style={styles.deleteBtnText}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                  <Text style={styles.meta}>
                    {formatDisplayDate(expense.expense_date)}
                    {expense.user?.name ? ` · By ${expense.user.name}` : ''}
                  </Text>
                  {expense.description ? <Text style={styles.noteText}>{expense.description}</Text> : null}
                </View>
              ))
            )}
            {page < lastPage ? (
              <Button
                title={`Load More (Showing ${expenses.length} of ${totalExpenses})`}
                onPress={loadMoreExpenses}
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

function SummaryCard({label, value, danger = false}: {label: string; value: string; danger?: boolean}) {
  return (
    <View style={[styles.summaryCard, danger && styles.summaryCardDanger]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, danger && styles.summaryValueDanger]} numberOfLines={1}>
        {value}
      </Text>
    </View>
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
  addExpenseBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addExpenseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  newTypeBtn: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newTypeText: {
    color: colors.text,
    fontSize: 13,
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
  summaryCardDanger: {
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
  summaryValueDanger: {
    color: '#B91C1C',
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
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -4,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  newCategoryLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  helper: {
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
    color: '#B91C1C',
    fontSize: 18,
    fontWeight: '900',
  },
  typePill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 3,
  },
  typePillText: {
    color: '#991B1B',
    fontSize: 11,
    fontWeight: '800',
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
  noteText: {
    color: colors.text,
    fontSize: 13,
    marginTop: 4,
  },
});
