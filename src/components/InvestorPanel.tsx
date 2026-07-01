import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {createInvestorApi, deleteInvestorApi, listInvestorsApi, updateInvestorApi} from '../api/investors';
import type {Investor, Shop} from '../types/api';
import {colors} from '../theme/theme';
import {Button, Field, Message} from './FormControls';

type Props = {
  token: string;
  shop: Shop;
};

export function InvestorPanel({token, shop}: Props) {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [payoutType, setPayoutType] = useState<'percentage' | 'fixed_amount'>('percentage');
  const [payoutValue, setPayoutValue] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [notes, setNotes] = useState('');

  const selectedInvestor = useMemo(
    () => investors.find(item => item.id === editingId) || null,
    [editingId, investors],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listInvestorsApi(token, shop.id);
      setInvestors(response.data?.investors || []);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Failed to load investors.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedInvestor) {
      return;
    }

    setName(selectedInvestor.name);
    setEmail(selectedInvestor.email || '');
    setPayoutType(selectedInvestor.payout_type);
    setPayoutValue(selectedInvestor.payout_value);
    setStatus(selectedInvestor.status);
    setNotes(selectedInvestor.notes || '');
  }, [selectedInvestor]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setEmail('');
    setPayoutType('percentage');
    setPayoutValue('');
    setStatus('active');
    setNotes('');
  }

  async function submit() {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        const response = await updateInvestorApi(token, shop.id, editingId, {
          name,
          email: email || null,
          payout_type: payoutType,
          payout_value: payoutValue,
          status,
          notes: notes || null,
        });

        setInvestors(current => current.map(item => (item.id === editingId ? response.data!.investor : item)));
        setSuccess('Investor updated.');
      } else {
        const response = await createInvestorApi(token, shop.id, {
          name,
          email: email || undefined,
          payout_type: payoutType,
          payout_value: payoutValue,
          status,
          notes: notes || undefined,
        });

        setInvestors(current => [response.data!.investor, ...current]);
        setSuccess('Investor added.');
      }

      resetForm();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Investor save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function removeInvestor(id: number) {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await deleteInvestorApi(token, shop.id, id);
      setInvestors(current => current.filter(item => item.id !== id));
      if (editingId === id) {
        resetForm();
      }
      setSuccess('Investor removed.');
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Investor delete failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Investor Module</Text>
      <Text style={styles.copy}>Add shop investors with percentage share or fixed amount.</Text>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}

      <View style={styles.list}>
        {investors.length ? (
          investors.map(item => (
            <Pressable
              key={item.id}
              style={styles.listItem}
              onPress={() => {
                setEditingId(item.id);
                setName(item.name);
                setEmail(item.email || '');
                setPayoutType(item.payout_type);
                setPayoutValue(item.payout_value);
                setStatus(item.status);
                setNotes(item.notes || '');
              }}>
              <View style={styles.listTop}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <Text style={styles.itemMeta}>{item.status}</Text>
              </View>
              <Text style={styles.itemText}>{item.payout_type === 'percentage' ? `${item.payout_value}%` : `Rs ${item.payout_value}`}</Text>
              {item.email ? <Text style={styles.itemText}>{item.email}</Text> : null}
            </Pressable>
          ))
        ) : (
          <Text style={styles.empty}>{loading ? 'Loading investors...' : 'No investors added yet.'}</Text>
        )}
      </View>

      <Field label="Investor name" value={name} onChangeText={setName} placeholder="Ali Khan" />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="investor@example.com" keyboardType="email-address" />

      <Text style={styles.label}>Payout type</Text>
      <View style={styles.segmentRow}>
        <Segment active={payoutType === 'percentage'} label="Percentage" onPress={() => setPayoutType('percentage')} />
        <Segment active={payoutType === 'fixed_amount'} label="Fixed amount" onPress={() => setPayoutType('fixed_amount')} />
      </View>

      <Field
        label={payoutType === 'percentage' ? 'Percentage share' : 'Fixed amount'}
        value={payoutValue}
        onChangeText={setPayoutValue}
        placeholder={payoutType === 'percentage' ? '15' : '50000'}
        keyboardType="numeric"
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional notes" />

      <Text style={styles.label}>Status</Text>
      <View style={styles.segmentRow}>
        <Segment active={status === 'active'} label="Active" onPress={() => setStatus('active')} />
        <Segment active={status === 'inactive'} label="Inactive" onPress={() => setStatus('inactive')} />
      </View>

      <Button title={editingId ? 'Update investor' : 'Add investor'} onPress={submit} loading={saving} />
      {editingId ? <Button title="Cancel edit" onPress={resetForm} variant="secondary" /> : null}

      <Text style={styles.helper}>Tap an investor to edit or delete from the list.</Text>
      {investors.map(item => (
        <View key={`actions-${item.id}`} style={styles.actionRow}>
          <Text style={styles.actionLabel}>{item.name}</Text>
          <Pressable onPress={() => removeInvestor(item.id)} style={styles.deleteButton}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function Segment({active, label, onPress}: {active: boolean; label: string; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={[styles.segment, active && styles.segmentActive]}>
      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
    </Pressable>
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
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
  },
  copy: {
    color: colors.muted,
    lineHeight: 20,
    marginBottom: 12,
  },
  list: {
    gap: 10,
    marginBottom: 12,
  },
  listItem: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
  },
  listTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemTitle: {
    color: colors.text,
    fontWeight: '900',
  },
  itemMeta: {
    color: colors.primary,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  itemText: {
    color: colors.muted,
    marginTop: 4,
  },
  empty: {
    color: colors.muted,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  segment: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.text,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  helper: {
    color: colors.muted,
    marginTop: 12,
    marginBottom: 8,
  },
  actionRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionLabel: {
    color: colors.text,
    flex: 1,
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '800',
  },
});

