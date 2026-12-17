import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {
  createExpenseApi,
  createExpenseTypeApi,
  deleteExpenseApi,
  listExpensesApi,
  listExpenseTypesApi,
  updateExpenseApi,
} from '../api/expenses';
import {colors} from '../theme/theme';
import type {Expense, ExpenseSummary, ExpenseType, Shop} from '../types/api';
import {formatDisplayDate, formatPKR} from '../utils/format';
import {useLang} from '../utils/i18n';
import {enqueueOfflineAction, isOfflineNetworkError} from '../utils/offlineQueue';
import {DateTimeField} from './DateTimeField';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {useOnScrollEnd} from './PageShell';
import {SelectField} from './SelectField';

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
  const {t} = useLang();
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
      {label: t('General Expense', 'Aam Kharcha', 'عام خرچ'), value: ''},
      ...types.map(type => ({label: type.name, value: String(type.id)})),
    ],
    [t, types],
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

  const loadMoreExpenses = useCallback(async () => {
    if (view !== 'list' || loadingMore || loading || page >= lastPage) {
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
      setError(exception instanceof Error ? exception.message : t('Could not load more expenses.', 'Mazeed kharche load nahi ho sake.', 'مزید اخراجات لوڈ نہیں ہو سکے۔'));
    } finally {
      setLoadingMore(false);
    }
  }, [lastPage, loading, loadingMore, page, shop.id, t, token, totalExpenses, view]);

  useOnScrollEnd(loadMoreExpenses);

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
      {loading && expenses.length === 0 ? <LoadingOverlay text={t('Loading expenses', 'Kharche load ho rahe hain', 'اخراجات لوڈ ہو رہے ہیں')} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      {view === 'type' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <Text style={styles.panelTitle}>{t('New Expense Category', 'Kharche ki Nayi Qism', 'خرچ کی نئی قسم')}</Text>
            <Pressable onPress={() => setView('form')} style={styles.linkButton}>
              <Text style={styles.linkText}>{t('Back', 'Wapas', 'واپس')}</Text>
            </Pressable>
          </View>
          <Field
            label={t('Category Name', 'Qism ka Naam', 'قسم کا نام')}
            value={typeName}
            onChangeText={setTypeName}
            placeholder={t('e.g. Electricity Bill, Rent, Tea', 'Maslan Bijli Bill, Kiraya, Chai', 'مثلاً بجلی بل، کرایہ، چائے')}
            autoFocus
          />
          <Button title={t('Save Category', 'Mehfooz Karein', 'محفوظ کریں')} onPress={saveType} loading={saving} />
        </View>
      ) : view === 'form' ? (
        <View style={styles.panel}>
          <View style={styles.panelHeaderRow}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>
                {editingId ? t('Edit Expense', 'Kharcha Tabdeel Karein', 'خرچ میں ترمیم کریں') : t('Add Expense', 'Naya Kharcha', 'نیا خرچ')}
              </Text>
              <Text style={styles.shopBadge}>{t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}</Text>
            </View>
            <Pressable onPress={() => setView('list')} style={styles.linkButton}>
              <Text style={styles.linkText}>{t('Cancel', 'Band Karein', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>

          <Field
            label={t('Amount (Rs)', 'Raqam (Rs)', 'رقم (روپے)')}
            value={amount}
            onChangeText={setAmount}
            placeholder="e.g. 2500"
            keyboardType="decimal-pad"
            autoFocus={!editingId}
          />

          <View style={styles.categoryHeader}>
            <Text style={styles.fieldLabel}>{t('Expense Type', 'Kharche ki Qism', 'خرچ کی قسم')}</Text>
            <Pressable onPress={openAddType}>
              <Text style={styles.newCategoryLink}>{t('+ New Category', '+ Nayi Qism', '+ نئی قسم')}</Text>
            </Pressable>
          </View>
          <SelectField
            label=""
            placeholder={t('Choose category', 'Qism chunein', 'قسم منتخب کریں')}
            value={selectedTypeId}
            options={typeOptions}
            onChange={setSelectedTypeId}
            emptyLabel={t('No categories yet', 'Abhi koi qism nahi', 'ابھی کوئی قسم نہیں')}
          />

          <DateTimeField
            label={t('Date', 'Tareekh', 'تاریخ')}
            value={expenseDate}
            mode="date"
            onChange={setExpenseDate}
            placeholder="YYYY-MM-DD"
          />

          <Field
            label={t('Note (Optional)', 'Note (Ikhtiyari)', 'نوٹ (اختیاری)')}
            value={description}
            onChangeText={setDescription}
            placeholder={t('e.g. Shop electricity bill', 'Maslan dukaan ka bijli bill', 'مثلاً دکان کا بجلی بل')}
          />

          <Button
            title={editingId ? t('Update Expense', 'Tabdeel Karein', 'اپ ڈیٹ کریں') : t('Save Expense', 'Mehfooz Karein', 'محفوظ کریں')}
            onPress={saveExpense}
            loading={saving}
          />
        </View>
      ) : (
        <>
          <View style={styles.topActionRow}>
            <Pressable onPress={openAddExpense} style={styles.addExpenseBtn}>
              <Text style={styles.addExpenseText}>{t('+ Add Expense', '+ Naya Kharcha', '+ نیا خرچ')}</Text>
            </Pressable>
            <Pressable onPress={openAddType} style={styles.newTypeBtn}>
              <Text style={styles.newTypeText}>{t('+ Category', '+ Qism', '+ قسم')}</Text>
            </Pressable>
          </View>

          <View style={styles.summaryGrid}>
            <SummaryCard label={t('Today’s Expenses', 'Aaj ka Kharcha', 'آج کے اخراجات')} value={money(summary.today_total)} danger />
            <SummaryCard label={t('This Month', 'Is Mahine', 'اس مہینے')} value={money(summary.month_total)} danger />
            <SummaryCard label={t('Overall', 'Kul Kharcha', 'کل اخراجات')} value={money(summary.overall_total)} />
            <SummaryCard label={t('Entries', 'Indrajaat', 'اندراجات')} value={String(summary.total_entries)} />
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>{t('Recent Expenses', 'Haalia Kharche', 'حالیہ اخراجات')}</Text>
            {expenses.length === 0 ? (
              <Text style={styles.helper}>
                {t(
                  'No expenses recorded yet. Tap “+ Add Expense” above to start.',
                  'Abhi koi kharcha darj nahi. Upar "+ Naya Kharcha" dabayein.',
                  'ابھی کوئی خرچ درج نہیں۔ اوپر "+ نیا خرچ" دبائیں۔',
                )}
              </Text>
            ) : (
              expenses.map(expense => (
                <View key={expense.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.cardMain}>
                      <Text style={styles.amount}>{money(expense.amount)}</Text>
                      <View style={styles.typePill}>
                        <Text style={styles.typePillText}>{expense.type?.name || t('General Expense', 'Aam Kharcha', 'عام خرچ')}</Text>
                      </View>
                    </View>
                    <View style={styles.cardActions}>
                      <Pressable onPress={() => openEditExpense(expense)} style={styles.editBtn}>
                        <Text style={styles.editBtnText}>{t('Edit', 'Tabdeel', 'ترمیم')}</Text>
                      </Pressable>
                      <Pressable onPress={() => confirmDelete(expense)} style={styles.deleteBtn}>
                        <Text style={styles.deleteBtnText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                      </Pressable>
                    </View>
                  </View>
                  <Text style={styles.meta}>
                    {formatDisplayDate(expense.expense_date)}
                    {expense.user?.name ? ` · ${t('By', 'Az', 'از')} ${expense.user.name}` : ''}
                  </Text>
                  {expense.description ? <Text style={styles.noteText}>{expense.description}</Text> : null}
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
                  `Showing ${expenses.length} of ${totalExpenses}`,
                  `${totalExpenses} mein se ${expenses.length} dikhaye ja rahe hain`,
                  `${totalExpenses} میں سے ${expenses.length} دکھائے جا رہے ہیں`,
                )}
              </Text>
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
