import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, Alert, Linking, Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {
  createCustomerApi,
  createCustomerTransactionApi,
  createSupplierApi,
  createSupplierTransactionApi,
  deleteCustomerApi,
  deleteSupplierApi,
  listCustomersApi,
  listCustomerTransactionsApi,
  listSuppliersApi,
  listSupplierTransactionsApi,
  updateCustomerApi,
  updateSupplierApi,
} from '../api/khata';
import {colors} from '../theme/theme';
import type {
  Customer,
  CustomerSummary,
  CustomerTransaction,
  Shop,
  Supplier,
  SupplierSummary,
  SupplierTransaction,
} from '../types/api';
import {formatDisplayDate, formatPKR, todayLocalDate} from '../utils/format';
import {useLang} from '../utils/i18n';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';

type Props = {
  token: string;
  shop: Shop;
};

type KhataTab = 'customers' | 'suppliers';

type TxModalState =
  | {kind: 'customer'; party: Customer; type: 'debit' | 'credit'}
  | {kind: 'supplier'; party: Supplier; type: 'purchase' | 'payment'}
  | null;

function formatWhatsAppPhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function KhataPanel({token, shop}: Props) {
  const {t} = useLang();
  const [tab, setTab] = useState<KhataTab>('customers');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSummary, setCustomerSummary] = useState<CustomerSummary>({
    total_customers: 0,
    total_receivable: 0,
  });
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierSummary, setSupplierSummary] = useState<SupplierSummary>({
    total_suppliers: 0,
    total_payable: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddParty, setShowAddParty] = useState(false);
  const [editingPartyId, setEditingPartyId] = useState<number | null>(null);
  const [partyName, setPartyName] = useState('');
  const [partyCompany, setPartyCompany] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [partyOpening, setPartyOpening] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return customers;
    }
    return customers.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q),
    );
  }, [customers, searchQuery]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return suppliers;
    }
    return suppliers.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        (s.company || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q),
    );
  }, [searchQuery, suppliers]);

  const [txModal, setTxModal] = useState<TxModalState>(null);
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [customerLogs, setCustomerLogs] = useState<Record<number, CustomerTransaction[]>>({});
  const [supplierLogs, setSupplierLogs] = useState<Record<number, SupplierTransaction[]>>({});
  const [loadingHistoryId, setLoadingHistoryId] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [custRes, suppRes] = await Promise.all([
        listCustomersApi(token, shop.id),
        listSuppliersApi(token, shop.id),
      ]);
      setCustomers(custRes.data?.customers || []);
      setCustomerSummary(custRes.data?.summary || {total_customers: 0, total_receivable: 0});
      setSuppliers(suppRes.data?.suppliers || []);
      setSupplierSummary(suppRes.data?.summary || {total_suppliers: 0, total_payable: 0});
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load khata.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function resetPartyForm() {
    setEditingPartyId(null);
    setPartyName('');
    setPartyCompany('');
    setPartyPhone('');
    setPartyAddress('');
    setPartyOpening('');
    setShowAddParty(false);
  }

  function openEditCustomer(customer: Customer) {
    setEditingPartyId(customer.id);
    setPartyName(customer.name);
    setPartyPhone(customer.phone || '');
    setPartyAddress(customer.address || '');
    setPartyOpening('');
    setError('');
    setMessage('');
    setShowAddParty(true);
  }

  function openEditSupplier(supplier: Supplier) {
    setEditingPartyId(supplier.id);
    setPartyName(supplier.name);
    setPartyCompany(supplier.company || '');
    setPartyPhone(supplier.phone || '');
    setPartyAddress(supplier.address || '');
    setPartyOpening('');
    setError('');
    setMessage('');
    setShowAddParty(true);
  }

  async function saveParty() {
    if (!partyName.trim()) {
      setError('Name is required.');
      return;
    }

    const openingNum = partyOpening.trim() ? Number(partyOpening) : 0;
    if (!editingPartyId && (!Number.isFinite(openingNum) || openingNum < 0)) {
      setError('Enter a valid opening balance.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      if (tab === 'customers') {
        if (editingPartyId) {
          await updateCustomerApi(token, shop.id, editingPartyId, {
            name: partyName.trim(),
            phone: partyPhone.trim() || null,
            address: partyAddress.trim() || null,
          });
          setMessage('Customer updated.');
        } else {
          await createCustomerApi(token, shop.id, {
            name: partyName.trim(),
            phone: partyPhone.trim() || undefined,
            address: partyAddress.trim() || undefined,
            opening_balance: openingNum > 0 ? openingNum : undefined,
          });
          setMessage('Customer added to Khata.');
        }
      } else if (editingPartyId) {
        await updateSupplierApi(token, shop.id, editingPartyId, {
          name: partyName.trim(),
          company: partyCompany.trim() || null,
          phone: partyPhone.trim() || null,
          address: partyAddress.trim() || null,
        });
        setMessage('Supplier updated.');
      } else {
        await createSupplierApi(token, shop.id, {
          name: partyName.trim(),
          company: partyCompany.trim() || undefined,
          phone: partyPhone.trim() || undefined,
          address: partyAddress.trim() || undefined,
          opening_balance: openingNum > 0 ? openingNum : undefined,
        });
        setMessage('Supplier added to Khata.');
      }

      resetPartyForm();
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteParty(kind: 'customer' | 'supplier', id: number, name: string) {
    Alert.alert(
      kind === 'customer' ? 'Delete Customer' : 'Delete Supplier',
      `Remove ${name} from Khata?`,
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
              if (kind === 'customer') {
                await deleteCustomerApi(token, shop.id, id);
                setMessage('Customer deleted.');
              } else {
                await deleteSupplierApi(token, shop.id, id);
                setMessage('Supplier deleted.');
              }
              if (editingPartyId === id) {
                resetPartyForm();
              }
              if (expandedId === id) {
                setExpandedId(null);
              }
              await refresh();
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : 'Could not delete entry.');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  function openTxModal(next: TxModalState) {
    setTxAmount('');
    setTxNote('');
    setError('');
    setTxModal(next);
  }

  async function saveTransaction() {
    if (!txModal) {
      return;
    }

    const amountNum = Number(txAmount);
    if (!txAmount.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      setError('Enter a valid amount.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const today = todayLocalDate();
      if (txModal.kind === 'customer') {
        await createCustomerTransactionApi(token, shop.id, txModal.party.id, {
          type: txModal.type,
          amount: amountNum,
          transaction_date: today,
          note: txNote.trim() || undefined,
        });
        setMessage(txModal.type === 'debit' ? 'Udhaar recorded.' : 'Wapsi recorded.');
        if (expandedId === txModal.party.id) {
          const hist = await listCustomerTransactionsApi(token, shop.id, txModal.party.id);
          const raw = hist.data?.transactions;
          const items = Array.isArray(raw) ? raw : raw?.data || [];
          setCustomerLogs(prev => ({...prev, [txModal.party.id]: items}));
        }
      } else {
        await createSupplierTransactionApi(token, shop.id, txModal.party.id, {
          type: txModal.type,
          amount: amountNum,
          transaction_date: today,
          note: txNote.trim() || undefined,
        });
        setMessage(txModal.type === 'purchase' ? 'Maal udhaar recorded.' : 'Supplier payment recorded.');
        if (expandedId === txModal.party.id) {
          const hist = await listSupplierTransactionsApi(token, shop.id, txModal.party.id);
          const raw = hist.data?.transactions;
          const items = Array.isArray(raw) ? raw : raw?.data || [];
          setSupplierLogs(prev => ({...prev, [txModal.party.id]: items}));
        }
      }

      setTxModal(null);
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Transaction failed.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleHistory(kind: 'customer' | 'supplier', id: number) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(id);
    setLoadingHistoryId(id);
    setError('');

    try {
      if (kind === 'customer') {
        const res = await listCustomerTransactionsApi(token, shop.id, id);
        const raw = res.data?.transactions;
        const items = Array.isArray(raw) ? raw : raw?.data || [];
        setCustomerLogs(prev => ({...prev, [id]: items}));
      } else {
        const res = await listSupplierTransactionsApi(token, shop.id, id);
        const raw = res.data?.transactions;
        const items = Array.isArray(raw) ? raw : raw?.data || [];
        setSupplierLogs(prev => ({...prev, [id]: items}));
      }
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not load history.');
    } finally {
      setLoadingHistoryId(curr => (curr === id ? null : curr));
    }
  }

  function sendWhatsAppReminder(customer: Customer) {
    if (!customer.phone) {
      return;
    }
    const phone = formatWhatsAppPhone(customer.phone);
    const balance = formatPKR(customer.current_balance);
    const text = `Assalam-o-Alaikum ${customer.name}, ${shop.name} ki taraf se yaad dehani: aapka baqaya ${balance} hai. Shukriya!`;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => {
      setError('Could not open WhatsApp on this device.');
    });
  }

  return (
    <View style={styles.container}>
      {loading && customers.length === 0 && suppliers.length === 0 ? (
        <LoadingOverlay text={t('Loading ledger', 'Khata load ho raha hai', 'کھاتہ لوڈ ہو رہا ہے')} />
      ) : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => {
            setTab('customers');
            setExpandedId(null);
            setShowAddParty(false);
          }}
          style={[styles.tabBtn, tab === 'customers' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'customers' && styles.tabTextActive]}>
            {t('Customers', 'Gahak (Udhaar)', 'گاہک (ادھار)')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setTab('suppliers');
            setExpandedId(null);
            setShowAddParty(false);
          }}
          style={[styles.tabBtn, tab === 'suppliers' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'suppliers' && styles.tabTextActive]}>
            {t('Suppliers', 'Supplier (Baqaya)', 'سپلائر (بقایا)')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, styles.summaryGreen]}>
          <Text style={styles.summaryLabel}>{t('Total Receivable', 'Kul Wasooli', 'کل وصولی')}</Text>
          <Text style={styles.summaryValueGreen}>{formatPKR(customerSummary.total_receivable)}</Text>
        </View>
        <View style={[styles.summaryCard, styles.summaryRed]}>
          <Text style={styles.summaryLabel}>{t('Total Payable', 'Kul Baqaya', 'کل بقایا')}</Text>
          <Text style={styles.summaryValueRed}>{formatPKR(supplierSummary.total_payable)}</Text>
        </View>
      </View>

      {showAddParty ? (
        <View style={styles.panel}>
          <View style={styles.rowBetween}>
            <View style={styles.formTitleWrap}>
              <Text style={styles.panelTitle}>
                {editingPartyId
                  ? tab === 'customers'
                    ? t('Edit Customer', 'Gahak Mein Tarmeem', 'گاہک میں ترمیم کریں')
                    : t('Edit Supplier', 'Supplier Mein Tarmeem', 'سپلائر میں ترمیم کریں')
                  : tab === 'customers'
                  ? t('Add Customer', 'Naya Gahak', 'نیا گاہک')
                  : t('Add Supplier', 'Naya Supplier', 'نیا سپلائر')}
              </Text>
              <Text style={styles.shopBadge}>{t('Shop:', 'Dukaan:', 'دکان:')} {shop.name}</Text>
            </View>
            <Pressable onPress={resetPartyForm} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t('Cancel', 'Mansookh', 'منسوخ کریں')}</Text>
            </Pressable>
          </View>
          <Field
            label={tab === 'customers' ? t('Customer Name', 'Gahak Ka Naam', 'گاہک کا نام') : t('Supplier Name', 'Supplier Ka Naam', 'سپلائر کا نام')}
            value={partyName}
            onChangeText={setPartyName}
            placeholder={tab === 'customers' ? 'e.g. Tariq Mehmood' : 'e.g. Hamza Traders'}
          />
          <Field
            label={t('Phone Number (Optional)', 'Phone Number (Ikhtiyari)', 'فون نمبر (اختیاری)')}
            value={partyPhone}
            onChangeText={setPartyPhone}
            placeholder="03001234567"
            keyboardType="phone-pad"
          />
          {!editingPartyId ? (
            <Field
              label={t('Opening Balance (Rs, Optional)', 'Ibtidai Baqaya (Rupees, Ikhtiyari)', 'ابتدائی بقایا (روپے، اختیاری)')}
              value={partyOpening}
              onChangeText={setPartyOpening}
              placeholder="0"
              keyboardType="decimal-pad"
            />
          ) : null}
          {tab === 'suppliers' ? (
            <Field
              label={t('Company (Optional)', 'Company (Ikhtiyari)', 'کمپنی (اختیاری)')}
              value={partyCompany}
              onChangeText={setPartyCompany}
              placeholder="e.g. Metro Wholesale"
            />
          ) : null}
          <Field
            label={t('Address (Optional)', 'Pata (Ikhtiyari)', 'پتہ (اختیاری)')}
            value={partyAddress}
            onChangeText={setPartyAddress}
            placeholder="e.g. Main Bazar"
          />
          <Button
            title={
              editingPartyId
                ? tab === 'customers'
                  ? t('Update Customer', 'Tabdeel Karein', 'اپ ڈیٹ کریں')
                  : t('Update Supplier', 'Tabdeel Karein', 'اپ ڈیٹ کریں')
                : tab === 'customers'
                ? t('Save Customer', 'Mehfooz Karein', 'محفوظ کریں')
                : t('Save Supplier', 'Mehfooz Karein', 'محفوظ کریں')
            }
            onPress={saveParty}
            loading={saving}
          />
        </View>
      ) : (
        <View style={styles.searchRow}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              tab === 'customers'
                ? t('Search customer or phone...', 'Gahak ya phone talash karein...', 'گاہک یا فون تلاش کریں...')
                : t('Search supplier or phone...', 'Supplier ya phone talash karein...', 'سپلائر یا فون تلاش کریں...')
            }
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          <Pressable
            onPress={() => {
              resetPartyForm();
              setShowAddParty(true);
            }}
            style={styles.addMainBtn}>
            <Text style={styles.addMainText}>
              {tab === 'customers' ? t('+ Add Customer', '+ Naya Gahak', '+ نیا گاہک') : t('+ Add Supplier', '+ Naya Supplier', '+ نیا سپلائر')}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>
          {tab === 'customers'
            ? `${t('Customers', 'Gahak', 'گاہک')} (${filteredCustomers.length})`
            : `${t('Suppliers', 'Suppliers', 'سپلائرز')} (${filteredSuppliers.length})`}
        </Text>

        {tab === 'customers' ? (
          filteredCustomers.length === 0 ? (
            <Text style={styles.emptyText}>
              {searchQuery
                ? t('No matching customers found.', 'Koi gahak nahi mila.', 'کوئی گاہک نہیں ملا۔')
                : t('No customers yet. Tap “+ Add Customer” to track credit.', 'Abhi koi gahak nahi. Oopar "+ Naya Gahak" dabayein.', 'ابھی کوئی گاہک نہیں۔ اوپر "+ نیا گاہک" دبائیں۔')}
            </Text>
          ) : (
            filteredCustomers.map(customer => {
              const balance = Number(customer.current_balance || 0);
              const expanded = expandedId === customer.id;
              const logs = customerLogs[customer.id] || [];

              return (
                <View key={customer.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.partyInfo}>
                      <Text style={styles.partyName}>{customer.name}</Text>
                      {customer.phone ? <Text style={styles.partyMeta}>{customer.phone}</Text> : null}
                    </View>
                    <View style={styles.balanceWrap}>
                      <Text style={[styles.balanceAmount, balance > 0 ? styles.greenText : styles.mutedText]}>
                        {formatPKR(balance)}
                      </Text>
                      <Text style={styles.balanceTag}>{balance > 0 ? t('Receivable', 'Lena Hai', 'وصول کرنا ہے') : t('Settled', 'Saaf', 'صاف')}</Text>
                    </View>
                  </View>

                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => openTxModal({kind: 'customer', party: customer, type: 'debit'})}
                      style={[styles.actionBtn, styles.redBtn]}>
                      <Text style={styles.redBtnText}>{t('+ Credit', '+ Udhaar', '+ ادھار')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => openTxModal({kind: 'customer', party: customer, type: 'credit'})}
                      style={[styles.actionBtn, styles.greenBtn]}>
                      <Text style={styles.greenBtnText}>{t('+ Received', '+ Wasooli', '+ وصولی')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => toggleHistory('customer', customer.id)}
                      style={styles.actionBtn}>
                      <Text style={styles.actionBtnText}>{expanded ? t('Hide', 'Band', 'بند') : t('History', 'Tafseel', 'تفصیل')}</Text>
                    </Pressable>
                  </View>

                  <View style={styles.crudRow}>
                    <Pressable onPress={() => openEditCustomer(customer)} style={styles.miniEditBtn}>
                      <Text style={styles.miniEditText}>{t('Edit', 'Tarmeem', 'ترمیم')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDeleteParty('customer', customer.id, customer.name)}
                      style={styles.miniDeleteBtn}>
                      <Text style={styles.miniDeleteText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                    </Pressable>
                    {customer.phone && balance > 0 ? (
                      <Pressable
                        onPress={() => sendWhatsAppReminder(customer)}
                        style={styles.whatsappBtnInline}>
                        <Text style={styles.whatsappText}>{t('WhatsApp Reminder', 'WhatsApp Yaad Dehani', 'واٹس ایپ یاد دہانی')}</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {expanded ? (
                    <View style={styles.historyWrap}>
                      {loadingHistoryId === customer.id ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : logs.length === 0 ? (
                        <Text style={styles.emptyText}>{t('No transactions yet.', 'Abhi koi lain dain nahi.', 'ابھی کوئی لین دین نہیں۔')}</Text>
                      ) : (
                        logs.map(tx => (
                          <View key={tx.id} style={styles.txRow}>
                            <View style={styles.partyInfo}>
                              <Text style={styles.txTitle}>
                                {tx.type === 'debit' ? t('Credit Given', 'Udhaar Diya', 'ادھار دیا') : t('Payment Received', 'Wasooli Mili', 'وصولی ملی')} · {formatDisplayDate(tx.transaction_date)}
                              </Text>
                              {tx.note ? <Text style={styles.txMeta}>{tx.note}</Text> : null}
                            </View>
                            <Text style={[styles.txAmount, tx.type === 'debit' ? styles.redText : styles.greenText]}>
                              {tx.type === 'debit' ? '+' : '-'}
                              {formatPKR(tx.amount)}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })
          )
        ) : filteredSuppliers.length === 0 ? (
          <Text style={styles.emptyText}>
            {searchQuery
              ? t('No matching suppliers found.', 'Koi supplier nahi mila.', 'کوئی سپلائر نہیں ملا۔')
              : t('No suppliers yet. Tap “+ Add Supplier” to track payables.', 'Abhi koi supplier nahi. Oopar "+ Naya Supplier" dabayein.', 'ابھی کوئی سپلائر نہیں۔ اوپر "+ نیا سپلائر" دبائیں۔')}
          </Text>
        ) : (
          filteredSuppliers.map(supplier => {
            const balance = Number(supplier.current_balance || 0);
            const expanded = expandedId === supplier.id;
            const logs = supplierLogs[supplier.id] || [];

            return (
              <View key={supplier.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.partyInfo}>
                    <Text style={styles.partyName}>{supplier.name}</Text>
                    {supplier.company ? <Text style={styles.partyMeta}>{supplier.company}</Text> : null}
                    {supplier.phone ? <Text style={styles.partyMeta}>{supplier.phone}</Text> : null}
                  </View>
                  <View style={styles.balanceWrap}>
                    <Text style={[styles.balanceAmount, balance > 0 ? styles.redText : styles.mutedText]}>
                      {formatPKR(balance)}
                    </Text>
                    <Text style={styles.balanceTag}>{balance > 0 ? t('Payable', 'Dena Hai', 'ادا کرنا ہے') : t('Settled', 'Saaf', 'صاف')}</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => openTxModal({kind: 'supplier', party: supplier, type: 'purchase'})}
                    style={[styles.actionBtn, styles.redBtn]}>
                    <Text style={styles.redBtnText}>{t('+ Purchase', '+ Kharidari', '+ خریداری')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => openTxModal({kind: 'supplier', party: supplier, type: 'payment'})}
                    style={[styles.actionBtn, styles.greenBtn]}>
                    <Text style={styles.greenBtnText}>{t('+ Payment', '+ Adaigi', '+ ادائیگی')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => toggleHistory('supplier', supplier.id)}
                    style={styles.actionBtn}>
                    <Text style={styles.actionBtnText}>{expanded ? t('Hide', 'Band', 'بند') : t('History', 'Tafseel', 'تفصیل')}</Text>
                  </Pressable>
                </View>

                <View style={styles.crudRow}>
                  <Pressable onPress={() => openEditSupplier(supplier)} style={styles.miniEditBtn}>
                    <Text style={styles.miniEditText}>{t('Edit', 'Tarmeem', 'ترمیم')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => confirmDeleteParty('supplier', supplier.id, supplier.name)}
                    style={styles.miniDeleteBtn}>
                    <Text style={styles.miniDeleteText}>{t('Delete', 'Mitayein', 'حذف')}</Text>
                  </Pressable>
                </View>

                {expanded ? (
                  <View style={styles.historyWrap}>
                    {loadingHistoryId === supplier.id ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : logs.length === 0 ? (
                      <Text style={styles.emptyText}>{t('No transactions yet.', 'Abhi koi lain dain nahi.', 'ابھی کوئی لین دین نہیں۔')}</Text>
                    ) : (
                      logs.map(tx => (
                        <View key={tx.id} style={styles.txRow}>
                          <View style={styles.partyInfo}>
                            <Text style={styles.txTitle}>
                              {tx.type === 'purchase' ? t('Goods Purchased', 'Maal Kharida', 'سامان خریدا') : t('Payment Made', 'Adaigi Ki', 'ادائیگی کی')} · {formatDisplayDate(tx.transaction_date)}
                            </Text>
                            {tx.note ? <Text style={styles.txMeta}>{tx.note}</Text> : null}
                          </View>
                          <Text style={[styles.txAmount, tx.type === 'purchase' ? styles.redText : styles.greenText]}>
                            {tx.type === 'purchase' ? '+' : '-'}
                            {formatPKR(tx.amount)}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      <Modal visible={txModal !== null} transparent animationType="fade" onRequestClose={() => setTxModal(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setTxModal(null)}>
          <Pressable style={styles.modalSheet} onPress={() => undefined}>
            <View style={styles.rowBetween}>
              <Text style={styles.panelTitle}>
                {txModal?.kind === 'customer'
                  ? txModal.type === 'debit'
                    ? `${t('Add Credit', 'Udhaar Darj Karein', 'ادھار درج کریں')} — ${txModal.party.name}`
                    : `${t('Payment Received', 'Wasooli Darj Karein', 'وصولی درج کریں')} — ${txModal.party.name}`
                  : txModal?.type === 'purchase'
                  ? `${t('Add Purchase', 'Kharidari Darj Karein', 'خریداری درج کریں')} — ${txModal?.party.name}`
                  : `${t('Record Payment', 'Adaigi Darj Karein', 'ادائیگی درج کریں')} — ${txModal?.party.name}`}
              </Text>
              <Pressable onPress={() => setTxModal(null)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{t('Close', 'Band Karein', 'بند کریں')}</Text>
              </Pressable>
            </View>
            <Field
              label={t('Amount (Rs)', 'Raqam (Rupees)', 'رقم (روپے)')}
              value={txAmount}
              onChangeText={setTxAmount}
              placeholder="e.g. 2000"
              keyboardType="decimal-pad"
            />
            <Field
              label={t('Note (Optional)', 'Note (Ikhtiyari)', 'نوٹ (اختیاری)')}
              value={txNote}
              onChangeText={setTxNote}
              placeholder={t('e.g. Cash received', 'Maslan naqad wasool hue', 'مثلاً نقد وصول ہوئے')}
            />
            <Button title={t('Save Entry', 'Mehfooz Karein', 'محفوظ کریں')} onPress={saveTransaction} loading={saving} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minHeight: 200,
    position: 'relative',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  summaryGreen: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  summaryRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  summaryValueGreen: {
    color: '#047857',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  summaryValueRed: {
    color: '#B91C1C',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    color: colors.text,
    fontSize: 13,
  },
  addMainBtn: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMainText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  panel: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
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
    flexShrink: 1,
  },
  cancelBtn: {
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: '#F1F5F9',
  },
  cancelText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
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
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  partyInfo: {
    flex: 1,
  },
  partyName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  partyMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  balanceWrap: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: 16,
    fontWeight: '900',
  },
  balanceTag: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  greenText: {
    color: '#047857',
  },
  redText: {
    color: '#B91C1C',
  },
  mutedText: {
    color: colors.muted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  greenBtn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  redBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  actionBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  greenBtnText: {
    color: '#047857',
    fontSize: 12,
    fontWeight: '900',
  },
  redBtnText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '900',
  },
  crudRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniEditBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: colors.successSoft,
  },
  miniEditText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
  },
  miniDeleteBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  miniDeleteText: {
    color: '#B91C1C',
    fontSize: 11,
    fontWeight: '900',
  },
  whatsappBtnInline: {
    flex: 1.2,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: '#16A34A',
  },
  whatsappText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  historyWrap: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: 10,
    padding: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  txTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  txMeta: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  modalSheet: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
});
