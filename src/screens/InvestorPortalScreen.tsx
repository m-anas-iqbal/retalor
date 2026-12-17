import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, View} from 'react-native';
import {logoutApi} from '../api/auth';
import {getInvestorPortalApi} from '../api/investors';
import {Button, Message} from '../components/FormControls';
import {LoadingOverlay} from '../components/Loader';
import {colors} from '../theme/theme';
import type {InvestorDailyEarning, InvestorPortalInvestment, User} from '../types/api';
import {formatDisplayDate, formatPKR} from '../utils/format';
import {useLang} from '../utils/i18n';

type Props = {
  token: string;
  user: User;
  onLogout: () => void;
};

export function InvestorPortalScreen({token, user, onLogout}: Props) {
  const {t} = useLang();
  const [investments, setInvestments] = useState<InvestorPortalInvestment[]>([]);
  const [reports, setReports] = useState<InvestorDailyEarning[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const response = await getInvestorPortalApi(token);
        setInvestments(response.data?.investments || []);
        setReports(response.data?.recent_reports || []);
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Could not load investor dashboard.');
        setInvestments([]);
        setReports([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function logout() {
    setSigningOut(true);
    try {
      await logoutApi(token);
    } catch {
      // Clear local session even if offline or expired
    } finally {
      setSigningOut(false);
      onLogout();
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {t('Investor Portal', 'Hissedar Hisaab', 'سرمایہ کار پورٹل')}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {user.name} · {t('Read-Only', 'Sirf Dekhne ke Liye', 'صرف دیکھنے کے لیے')}
          </Text>
        </View>
        <Pressable onPress={logout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>{t('Logout', 'Bahir Niklein', 'لاگ آؤٹ')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} colors={[colors.primary]} />
        }>
        {error ? (
          <View style={styles.errorWrap}>
            <Message type="error" text={error} />
            <Button title={t('Try Again', 'Dobara Koshish Karein', 'دوبارہ کوشش کریں')} onPress={() => loadDashboard()} variant="secondary" />
          </View>
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{t('My Linked Shops', 'Meri Dukaanein', 'میری دکانیں')}</Text>
          <Text style={styles.panelCopy}>{t('Your active shop investments and total earned payouts.', 'Aap ki chalu shirakat aur kul kamai.', 'آپ کی فعال سرمایہ کاری اور کل کمائی۔')}</Text>

          {investments.length === 0 && !loading && !error ? (
            <Text style={styles.emptyText}>{t('No active shop investments found.', 'Koi chalu shirakat nahi mili.', 'کوئی فعال سرمایہ کاری نہیں ملی۔')}</Text>
          ) : (
            <View style={styles.list}>
              {investments.map(item => (
                <View key={item.id} style={styles.investmentCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.shopName}>{item.shop_name}</Text>
                    <View style={styles.sharePill}>
                      <Text style={styles.sharePillText}>
                        {item.payout_type === 'percentage'
                          ? t(`${item.payout_value}% Share`, `${item.payout_value}% Hissa`, `${item.payout_value}% حصہ`)
                          : t(`Fixed ${formatPKR(item.payout_value)}`, `Muqarrar ${formatPKR(item.payout_value)}`, `مقررہ ${formatPKR(item.payout_value)}`)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.kpiRow}>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiLabel}>{t('Total Payout', 'Kul Hissa', 'کل حصہ')}</Text>
                      <Text style={styles.kpiValue}>{formatPKR(item.total_payout)}</Text>
                    </View>
                    <View style={styles.kpiBox}>
                      <Text style={styles.kpiLabel}>{t('Reports', 'Hisaab', 'رپورٹس')}</Text>
                      <Text style={styles.kpiValue}>{String(item.reports_count)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.panel}>
          <View style={styles.rowBetween}>
            <Text style={styles.panelTitle}>{t('Daily Earnings', 'Rozana Kamai', 'روزانہ کمائی')}</Text>
            <Text style={styles.countText}>{reports.length} {t('reports', 'hisaab', 'رپورٹس')}</Text>
          </View>

          {reports.length === 0 && !loading ? (
            <Text style={styles.emptyText}>{t('No daily earnings reports generated yet.', 'Abhi koi rozana hisaab tayyar nahi hua.', 'ابھی کوئی روزانہ رپورٹ تیار نہیں ہوئی۔')}</Text>
          ) : (
            <View style={styles.list}>
              {reports.map(report => (
                <View key={report.id} style={styles.reportCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.reportDate}>{formatDisplayDate(report.report_date)}</Text>
                    <View style={styles.statusPill}>
                      <Text style={styles.statusText}>{report.status}</Text>
                    </View>
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={styles.reportMeta}>
                      {t('Sales', 'Bikri', 'فروخت')} {formatPKR(report.total_sales)} · {t('Net', 'Munafa', 'منافع')} {formatPKR(report.net_profit)}
                    </Text>
                    <Text style={styles.payoutValue}>{formatPKR(report.payout_amount)}</Text>
                  </View>

                  {report.notes ? <Text style={styles.reportNote}>{report.notes}</Text> : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {loading && !refreshing ? <LoadingOverlay text={t('Loading earnings', 'Hisaab aa raha hai', 'حساب لوڈ ہو رہا ہے')} /> : null}
      {signingOut ? <LoadingOverlay text={t('Signing out', 'Bahir nikal rahe hain', 'لاگ آؤٹ ہو رہا ہے')} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    minHeight: 58,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#166A4F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  subtitle: {
    color: '#D1FAE5',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  logoutButton: {
    minHeight: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  content: {
    padding: 14,
    gap: 12,
    paddingBottom: 28,
  },
  errorWrap: {
    gap: 8,
  },
  panel: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  panelCopy: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 12,
  },
  countText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.muted,
    marginTop: 8,
  },
  list: {
    gap: 10,
    marginTop: 10,
  },
  investmentCard: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shopName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    flex: 1,
  },
  sharePill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  sharePillText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '900',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  kpiValue: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 3,
  },
  reportCard: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  reportDate: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#EFF6FF',
  },
  statusText: {
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  reportMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  payoutValue: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  reportNote: {
    color: colors.muted,
    fontSize: 12,
  },
});
