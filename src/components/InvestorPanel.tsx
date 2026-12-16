import React, {useCallback, useEffect, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {createInvestorApi, deleteInvestorApi, listInvestorsApi, updateInvestorApi} from '../api/investors';
import type {Investor, InvestorSummary, Shop} from '../types/api';
import {colors} from '../theme/theme';
import {Button, Field, Message} from './FormControls';

type Props = {
  token: string;
  shop: Shop;
};

export function InvestorPanel({token, shop}: Props) {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [summary, setSummary] = useState<InvestorSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [payoutType, setPayoutType] = useState<'percentage' | 'fixed_amount'>('percentage');
  const [payoutValue, setPayoutValue] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listInvestorsApi(token, shop.id);
      setInvestors(response.data?.investors || []);
      setSummary(response.data?.summary || null);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Failed to load investors.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    load();
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setEmail('');
    setPassword('');
    setPayoutType('percentage');
    setPayoutValue('');
    setStatus('active');
    setNotes('');
  }

  function startEdit(item: Investor) {
    setEditingId(item.id);
    setName(item.name);
    setEmail(item.email || '');
    setPassword('');
    setPayoutType(item.payout_type);
    setPayoutValue(item.payout_value);
    setStatus(item.status);
    setNotes(item.notes || '');
    setError('');
    setSuccess('');
  }

  async function submit() {
    if (!name.trim()) {
      setError('Investor name is required.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        const response = await updateInvestorApi(token, shop.id, editingId, {
          name: name.trim(),
          email: email.trim() || null,
          payout_type: payoutType,
          payout_value: payoutValue,
          status,
          notes: notes.trim() || null,
        });

        setInvestors(current => current.map(item => (item.id === editingId ? response.data!.investor : item)));
        setSuccess('Investor updated.');
      } else {
        const response = await createInvestorApi(token, shop.id, {
          name: name.trim(),
          email: email.trim() || undefined,
          password: password.trim() || undefined,
          payout_type: payoutType,
          payout_value: payoutValue,
          status,
          notes: notes.trim() || undefined,
        });

        setInvestors(current => [response.data!.investor, ...current]);
        setSuccess('Investor added.');
      }

      resetForm();
      await load();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Investor save failed.');
    } finally {
      setSaving(false);
    }
  }

  function confirmRemoveInvestor(item: Investor) {
    Alert.alert('Delete Investor', `Remove ${item.name} from this shop?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setError('');
          setSuccess('');

          try {
            await deleteInvestorApi(token, shop.id, item.id);
            setInvestors(current => current.filter(inv => inv.id !== item.id));
            if (editingId === item.id) {
              resetForm();
            }
            setSuccess('Investor removed.');
            await load();
          } catch (exception) {
            setError(exception instanceof Error ? exception.message : 'Investor delete failed.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  const investorsDisabled = summary !== null && summary.investor_limit === 0;
  const investorLimitReached =
    summary !== null && summary.investor_limit !== null && summary.investor_limit > 0 && summary.investors_remaining === 0;

  return (
    <View style={styles.wrap}>
      {error ? <Message type="error" text={error} /> : null}
      {success ? <Message type="success" text={success} /> : null}

      {summary ? (
        <View style={[styles.quotaBanner, investorsDisabled && styles.quotaBannerWarn]}>
          <View style={styles.quotaRow}>
            <Text style={[styles.quotaTitle, investorsDisabled && styles.quotaTitleWarn]}>
              Investors: {summary.total_investors} / {summary.investor_limit === null ? 'Unlimited' : summary.investor_limit}
            </Text>
            <View style={[styles.viewPill, summary.allow_investor_view ? styles.viewPillOn : styles.viewPillOff]}>
              <Text style={[styles.viewPillText, summary.allow_investor_view ? styles.viewPillTextOn : styles.viewPillTextOff]}>
                {summary.allow_investor_view ? 'Portal Enabled' : 'Portal Off'}
              </Text>
            </View>
          </View>
          {investorsDisabled ? (
            <Text style={styles.quotaCopy}>Upgrade plan to add investors.</Text>
          ) : investorLimitReached ? (
            <Text style={styles.quotaCopy}>Investor limit reached on your current plan. Upgrade to add more.</Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.panel}>
        <Text style={styles.title}>Shop Investors</Text>
        <Text style={styles.copy}>Partners who receive a percentage share or fixed daily payout.</Text>

        <View style={styles.list}>
          {investors.length ? (
            investors.map(item => (
              <View key={item.id} style={styles.listItem}>
                <View style={styles.listTop}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{item.name}</Text>
                    <Text style={styles.itemShare}>
                      {item.payout_type === 'percentage' ? `${item.payout_value}% profit share` : `Fixed Rs ${item.payout_value}`}
                    </Text>
                    {item.email ? <Text style={styles.itemText}>{item.email}</Text> : null}
                  </View>
                  <View style={[styles.statusPill, item.status === 'active' ? styles.activePill : styles.inactivePill]}>
                    <Text style={[styles.statusText, item.status === 'active' ? styles.activeText : styles.inactiveText]}>
                      {item.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <Pressable onPress={() => startEdit(item)} style={styles.editButton}>
                    <Text style={styles.editText}>Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => confirmRemoveInvestor(item)} style={styles.deleteButton}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>{loading ? 'Loading investors...' : 'No investors added yet.'}</Text>
          )}
        </View>
      </View>

      {!editingId && (investorsDisabled || investorLimitReached) ? (
        <View style={styles.panel}>
          <Text style={styles.title}>Add Investor</Text>
          <Text style={styles.copy}>
            {investorsDisabled
              ? 'Investors are not included in your current plan. Upgrade your subscription plan to add investors.'
              : 'You have reached the maximum number of investors allowed by your plan.'}
          </Text>
        </View>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.title}>{editingId ? 'Edit Investor' : 'Add Investor'}</Text>
          <Field label="Investor Name" value={name} onChangeText={setName} placeholder="e.g. Ali Khan" />
          <Field
            label="Email (Optional)"
            value={email}
            onChangeText={setEmail}
            placeholder="investor@example.com"
            keyboardType="email-address"
          />

          {!editingId ? (
            <View>
              <Field
                label="Login Password (Optional)"
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 8 characters"
                secureTextEntry
              />
              <Text style={styles.helperHint}>
                {summary?.allow_investor_view
                  ? 'Optional: set an email & password so this investor can log into the Read-Only Investor Portal.'
                  : 'Optional: set a password to link a login account (Investor Portal requires a plan with Investor View).'}
              </Text>
            </View>
          ) : null}

          <Text style={styles.label}>Payout Type</Text>
          <View style={styles.segmentRow}>
            <Segment active={payoutType === 'percentage'} label="Percentage (%)" onPress={() => setPayoutType('percentage')} />
            <Segment active={payoutType === 'fixed_amount'} label="Fixed (Rs)" onPress={() => setPayoutType('fixed_amount')} />
          </View>

          <Field
            label={payoutType === 'percentage' ? 'Percentage Share (%)' : 'Fixed Amount (Rs)'}
            value={payoutValue}
            onChangeText={setPayoutValue}
            placeholder={payoutType === 'percentage' ? '15' : '50000'}
            keyboardType="numeric"
          />
          <Field label="Notes (Optional)" value={notes} onChangeText={setNotes} placeholder="Optional notes" />

          <Text style={styles.label}>Status</Text>
          <View style={styles.segmentRow}>
            <Segment active={status === 'active'} label="Active" onPress={() => setStatus('active')} />
            <Segment active={status === 'inactive'} label="Inactive" onPress={() => setStatus('inactive')} />
          </View>

          <Button title={editingId ? 'Update Investor' : 'Add Investor'} onPress={submit} loading={saving} />
          {editingId ? <Button title="Cancel Edit" onPress={resetForm} variant="secondary" /> : null}
        </View>
      )}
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
  wrap: {
    gap: 12,
  },
  quotaBanner: {
    borderRadius: 14,
    padding: 13,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 6,
  },
  quotaBannerWarn: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  quotaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quotaTitle: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '900',
  },
  quotaTitleWarn: {
    color: '#C2410C',
  },
  quotaCopy: {
    color: '#9A3412',
    fontSize: 12,
    fontWeight: '700',
  },
  viewPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  viewPillOn: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  viewPillOff: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  viewPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  viewPillTextOn: {
    color: colors.primaryDark,
  },
  viewPillTextOff: {
    color: colors.muted,
  },
  panel: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  copy: {
    color: colors.muted,
    lineHeight: 19,
    marginBottom: 12,
  },
  helperHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -8,
    marginBottom: 12,
  },
  list: {
    gap: 10,
  },
  listItem: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    gap: 10,
  },
  listTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  itemShare: {
    color: colors.primary,
    fontWeight: '800',
    marginTop: 3,
  },
  itemText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  activePill: {
    backgroundColor: '#DCFCE7',
  },
  inactivePill: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  activeText: {
    color: colors.primaryDark,
  },
  inactiveText: {
    color: '#991B1B',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
  },
  editText: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 13,
  },
  deleteButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
  },
  deleteText: {
    color: colors.danger,
    fontWeight: '900',
    fontSize: 13,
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
});
