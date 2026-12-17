import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {createEmployeeApi, deleteEmployeeApi, listEmployeesApi, updateEmployeeApi} from '../api/employees';
import {Button, Field, Message} from './FormControls';
import {LoadingOverlay} from './Loader';
import {colors} from '../theme/theme';
import type {Employee, EmployeeSummary, Shop, User} from '../types/api';
import {useLang} from '../utils/i18n';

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
  const {t} = useLang();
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
      setMessage(t('Staff member added to shop.', 'Naya mulaazim dukaan mein shaamil kar diya gaya.', 'عملے کا رکن دکان میں شامل کر دیا گیا۔'));
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not add staff member.', 'Mulaazim shaamil nahi ho saka.', 'عملے کا رکن شامل نہیں ہو سکا۔'));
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
      setMessage(t('Staff member updated.', 'Mulaazim ki maloomat mehfooz ho gayi.', 'عملے کے رکن کی معلومات محفوظ ہو گئیں۔'));
      await refresh();
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : t('Could not update staff member.', 'Maloomat tabdeel nahi ho sakein.', 'معلومات تبدیل نہیں ہو سکیں۔'));
    } finally {
      setLoading(false);
    }
  }

  function confirmRemoveEmployee(employee: Employee) {
    Alert.alert(
      t('Remove Staff Member', 'Mulaazim Hatayein', 'عملے کا رکن حذف کریں'),
      t(
        `Remove ${employee.name} from ${shop.name}? They will lose access immediately.`,
        `Kya ${employee.name} ko ${shop.name} se hatana hai? Un ki rasai foran band ho jayegi.`,
        `کیا ${employee.name} کو ${shop.name} سے ہٹانا ہے؟ ان کی رسائی فوری طور پر ختم ہو جائے گی۔`,
      ),
      [
        {text: t('Cancel', 'Band Karein', 'منسوخ'), style: 'cancel'},
        {
          text: t('Remove', 'Mitayein', 'حذف کریں'),
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            setError('');
            setMessage('');

            try {
              await deleteEmployeeApi(token, shop.id, employee.id);
              setMessage(t('Staff member removed from shop.', 'Mulaazim dukaan se hata diya gaya.', 'عملے کا رکن دکان سے ہٹا دیا گیا۔'));
              await refresh();
            } catch (exception) {
              setError(exception instanceof Error ? exception.message : t('Could not remove staff member.', 'Mulaazim hataya nahi ja saka.', 'عملے کا رکن ہٹایا نہیں جا سکا۔'));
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
      {loading && employees.length === 0 ? <LoadingOverlay text={t('Loading staff', 'Mulaazim aa rahe hain', 'عملہ لوڈ ہو رہا ہے')} /> : null}
      {error ? <Message type="error" text={error} /> : null}
      {message ? <Message type="success" text={message} /> : null}

      <View style={styles.summaryGrid}>
        <SummaryCard label={t('Total Staff', 'Kul Mulaazim', 'کل عملہ')} value={String(summary.total_users)} />
        <SummaryCard label={t('Active Staff', 'Chalu Mulaazim', 'فعال عملہ')} value={String(summary.active_users)} />
        <SummaryCard label={t('Staff Limit', 'Mulaazim ki Hadd', 'عملے کی حد')} value={summary.seat_limit ? String(summary.seat_limit) : t('Unlimited', 'La-mehdood', 'لامحدود')} />
        <SummaryCard label={t('Staff Left', 'Baqi Gunjayish', 'بقیہ گنجائش')} value={summary.seats_remaining === null ? t('Unlimited', 'La-mehdood', 'لامحدود') : String(summary.seats_remaining)} />
      </View>

      {canManage ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{t('Add Staff Member', 'Naya Mulaazim Shaamil Karein', 'نیا رکن شامل کریں')}</Text>
          <Field label={t('Full Name', 'Poora Naam', 'پورا نام')} value={name} onChangeText={setName} placeholder={t('e.g. Ali Raza', 'Maslan Ali Raza', 'مثلاً علی رضا')} />
          <Field label={t('Email', 'Barqi Pata', 'ای میل')} value={email} onChangeText={setEmail} placeholder="staff@shop.com" keyboardType="email-address" />
          <Field label={t('Password', 'Khufiya Lafz', 'پاس ورڈ')} value={password} onChangeText={setPassword} placeholder={t('Minimum 8 characters', 'Kam az kam 8 huroof', 'کم از کم 8 حروف')} secureTextEntry />
          <Text style={styles.helper}>
            {t(
              'Password is only needed for a new user. Existing accounts are linked to your shop automatically.',
              'Khufiya lafz sirf naye shakhs ke liye zaroori hai. Purana khata khud dukaan se jur jayega.',
              'پاس ورڈ صرف نئے صارف کے لیے ضروری ہے۔ موجودہ اکاؤنٹ خود بخود دکان سے منسلک ہو جائے گا۔',
            )}
          </Text>
          <View style={styles.segmentRow}>
            <Pressable onPress={() => setRole('staff')} style={[styles.segment, role === 'staff' && styles.segmentActive]}>
              <Text style={[styles.segmentText, role === 'staff' && styles.segmentTextActive]}>{t('Staff', 'Mulaazim', 'عملہ')}</Text>
            </Pressable>
            <Pressable onPress={() => setRole('manager')} style={[styles.segment, role === 'manager' && styles.segmentActive]}>
              <Text style={[styles.segmentText, role === 'manager' && styles.segmentTextActive]}>{t('Manager', 'Nigrani Karne Wala', 'مینیجر')}</Text>
            </Pressable>
          </View>
          <Button title={t('Add Staff Member', 'Naya Mulaazim Shaamil Karein', 'نیا رکن شامل کریں')} onPress={addEmployee} loading={loading} />
        </View>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{t('Staff Access', 'Mulaazim ki Rasai', 'عملے کی رسائی')}</Text>
          <Text style={styles.helper}>
            {t(
              `Your current role is ${currentRole}. Only the shop owner can add or remove staff members.`,
              `Aap ka maujooda ohda ${currentRole} hai. Sirf dukaan ka malik mulaazim shaamil ya khatam kar sakta hai.`,
              `آپ کا موجودہ عہدہ ${currentRole} ہے۔ صرف دکان کا مالک عملے کو شامل یا حذف کر سکتا ہے۔`,
            )}
          </Text>
        </View>
      )}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>{t('Shop Team', 'Dukaan ke Mulaazim', 'دکان کی ٹیم')}</Text>
        {employees.length === 0 ? (
          <Text style={styles.helper}>{t('No staff members added yet.', 'Abhi koi mulaazim shaamil nahi kiya gaya.', 'ابھی تک عملے کا کوئی رکن شامل نہیں کیا گیا۔')}</Text>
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
                      {employeeStatus === 'active' ? t('Active', 'Chalu', 'فعال') : t('Inactive', 'Band', 'غیر فعال')}
                    </Text>
                  </View>
                </View>

                {canManage && !employee.is_owner ? (
                  <View style={styles.actionGrid}>
                    <MiniButton
                      title={employeeRole === 'staff' ? t('Make Manager', 'Nigran Banayein', 'مینیجر بنائیں') : t('Make Staff', 'Mulaazim Banayein', 'عملہ بنائیں')}
                      onPress={() => updateEmployee(employee, {role: employeeRole === 'staff' ? 'manager' : 'staff'})}
                    />
                    <MiniButton
                      title={employeeStatus === 'active' ? t('Deactivate', 'Band Karein', 'غیر فعال کریں') : t('Activate', 'Chalu Karein', 'فعال کریں')}
                      onPress={() => updateEmployee(employee, {status: employeeStatus === 'active' ? 'inactive' : 'active'})}
                    />
                    <MiniButton title={t('Remove', 'Mitayein', 'حذف کریں')} onPress={() => confirmRemoveEmployee(employee)} tone="danger" />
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
