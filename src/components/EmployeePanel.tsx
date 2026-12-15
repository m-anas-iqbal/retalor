import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {createEmployeeApi, deleteEmployeeApi, listEmployeesApi, updateEmployeeApi} from '../api/employees';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {colors} from '../theme/theme';
import type {Employee, EmployeeSummary, Shop, User} from '../types/api';

type Props = {
  token: string;
  shop: Shop;
  user: User;
};

const emptySummary: EmployeeSummary = {
  total_users: 0,
  active_users: 0,
  seat_limit: null,
  seats_remaining: null,
};

export function EmployeePanel({token, shop, user}: Props) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [summary, setSummary] = useState<EmployeeSummary>(emptySummary);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'manager' | 'staff'>('staff');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const currentShop = useMemo(
    () => user.shops?.find(item => item.id === shop.id) || shop,
    [shop, user.shops],
  );
  const currentRole = currentShop?.pivot?.role || 'staff';
  const canManage = currentRole === 'owner';

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await listEmployeesApi(token, shop.id);
      setEmployees(response.data?.employees || []);
      setSummary(response.data?.summary || emptySummary);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Employee load failed.');
    } finally {
      setLoading(false);
    }
  }, [shop.id, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addEmployee() {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await createEmployeeApi(token, shop.id, {
        name: name.trim(),
        email: email.trim(),
        password: password || undefined,
        password_confirmation: password || undefined,
        role,
        status: 'active',
      });
      setName('');
      setEmail('');
      setPassword('');
      setRole('staff');
      setMessage('Staff member added to shop.');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not add staff member.');
    } finally {
      setLoading(false);
    }
  }

  async function updateEmployee(employee: Employee, next: {role?: 'manager' | 'staff'; status?: 'active' | 'inactive'}) {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await updateEmployeeApi(token, shop.id, employee.id, next);
      setMessage('Staff member updated.');
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not update staff member.');
    } finally {
      setLoading(false);
    }
  }

  function confirmRemoveEmployee(employee: Employee) {
    Alert.alert(
      'Remove Staff Member',
      `Remove ${employee.name} from ${shop.name}? They will lose access immediately.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            setError('');
            setMessage('');

            try {
              await deleteEmployeeApi(token, shop.id, employee.id);
              setMessage('Staff member removed from shop.');
              await refresh();
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : 'Could not remove staff member.');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      {loading && employees.length === 0 ? <LoadingOverlay text="Loading staff" /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.summaryGrid}>
        <SummaryCard label="Total Staff" value={String(summary.total_users)} />
        <SummaryCard label="Active Staff" value={String(summary.active_users)} />
        <SummaryCard label="Staff Limit" value={summary.seat_limit ? String(summary.seat_limit) : 'Unlimited'} />
        <SummaryCard label="Staff Left" value={summary.seats_remaining === null ? 'Unlimited' : String(summary.seats_remaining)} />
      </View>

      {canManage ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Add Staff Member</Text>
          <Field label="Full Name" value={name} onChangeText={setName} placeholder="e.g. Ali Raza" />
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="staff@shop.com" keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} placeholder="Minimum 8 characters" secureTextEntry />
          <Text style={styles.helper}>
            Password is only needed for a new user. Existing accounts are linked to your shop automatically.
          </Text>
          <View style={styles.segmentRow}>
            <Pressable onPress={() => setRole('staff')} style={[styles.segment, role === 'staff' && styles.segmentActive]}>
              <Text style={[styles.segmentText, role === 'staff' && styles.segmentTextActive]}>Staff</Text>
            </Pressable>
            <Pressable onPress={() => setRole('manager')} style={[styles.segment, role === 'manager' && styles.segmentActive]}>
              <Text style={[styles.segmentText, role === 'manager' && styles.segmentTextActive]}>Manager</Text>
            </Pressable>
          </View>
          <Button title="Add Staff Member" onPress={addEmployee} loading={loading} />
        </View>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Staff Access</Text>
          <Text style={styles.helper}>
            Your current role is {currentRole}. Only the shop owner can add or remove staff members.
          </Text>
        </View>
      )}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Shop Team</Text>
        {employees.length === 0 ? (
          <Text style={styles.helper}>No staff members added yet.</Text>
        ) : (
          employees.map(employee => {
            const employeeRole = employee.pivot?.role || (employee.is_owner ? 'owner' : 'staff');
            const employeeStatus = employee.pivot?.status || 'active';

            return (
              <View key={employee.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.infoWrap}>
                    <Text style={styles.name}>{employee.name}</Text>
                    <Text style={styles.meta}>{employee.email}</Text>
                  </View>
                  <View style={styles.badges}>
                    <Text style={[styles.badge, styles.roleBadge]}>{employeeRole}</Text>
                    <Text style={[styles.badge, employeeStatus === 'active' ? styles.activeBadge : styles.inactiveBadge]}>
                      {employeeStatus}
                    </Text>
                  </View>
                </View>

                {canManage && !employee.is_owner ? (
                  <View style={styles.actionGrid}>
                    <MiniButton
                      title={employeeRole === 'staff' ? 'Make Manager' : 'Make Staff'}
                      onPress={() => updateEmployee(employee, {role: employeeRole === 'staff' ? 'manager' : 'staff'})}
                    />
                    <MiniButton
                      title={employeeStatus === 'active' ? 'Deactivate' : 'Activate'}
                      onPress={() => updateEmployee(employee, {status: employeeStatus === 'active' ? 'inactive' : 'active'})}
                    />
                    <MiniButton title="Remove" onPress={() => confirmRemoveEmployee(employee)} tone="danger" />
                  </View>
                ) : null}
              </View>
            );
          })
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

function MiniButton({title, onPress, tone = 'neutral'}: {title: string; onPress: () => void; tone?: 'neutral' | 'danger'}) {
  return (
    <Pressable onPress={onPress} style={[styles.miniButton, tone === 'danger' && styles.miniButtonDanger]}>
      <Text style={[styles.miniButtonText, tone === 'danger' && styles.miniButtonTextDanger]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    minHeight: 200,
    position: 'relative',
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
  panel: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 10,
  },
  helper: {
    color: colors.muted,
    marginBottom: 12,
    lineHeight: 19,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  segment: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  segmentActive: {
    borderColor: colors.primary,
    backgroundColor: colors.successSoft,
  },
  segmentText: {
    color: colors.text,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: colors.primary,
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
  infoWrap: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 5,
  },
  badge: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  roleBadge: {
    color: colors.primary,
    backgroundColor: colors.successSoft,
  },
  activeBadge: {
    color: colors.primaryDark,
    backgroundColor: '#DCFCE7',
  },
  inactiveBadge: {
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  miniButton: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniButtonDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  miniButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  miniButtonTextDanger: {
    color: colors.danger,
  },
});
