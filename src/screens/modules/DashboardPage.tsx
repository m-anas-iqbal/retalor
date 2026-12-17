import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {getDashboardApi} from '../../api/dashboard';
import {Message} from '../../components/FormControls';
import {Loader} from '../../components/Loader';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {colors} from '../../theme/theme';
import type {DashboardSummary, Shop, User} from '../../types/api';
import type {AppPage} from '../../types/navigation';
import {formatDisplayDate, formatPKR} from '../../utils/format';
import {useLang} from '../../utils/i18n';
import {flushOfflineQueue, getOfflineQueueCount} from '../../utils/offlineQueue';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  role: string;
  onNavigate: (page: AppPage) => void;
};

const emptyData: DashboardSummary = {
  today_sales: 0,
  today_expenses: 0,
  today_net: 0,
  today_purchases: 0,
  month_sales: 0,
  month_expenses: 0,
  month_purchases: 0,
  customer_receivable: 0,
  supplier_payable: 0,
  draft_audits_count: 0,
  shop_type_name: null,
  low_stock_count: 0,
  total_products: 0,
  subscription: null,
};

export function DashboardPage({token, user, shop, role, onNavigate}: Props) {
  const {t} = useLang();
  const [data, setData] = useState<DashboardSummary>(emptyData);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [error, setError] = useState('');

  const refreshOfflineCount = useCallback(async () => {
    try {
      const count = await getOfflineQueueCount();
      setPendingOfflineCount(Number(count || 0));
    } catch {
      setPendingOfflineCount(0);
    }
  }, []);

  const loadDashboard = useCallback(
    async (isPull = false) => {
      if (!shop) {
        return;
      }

      if (isPull) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const response = await getDashboardApi(token, shop.id);
        if (response.data) {
          setData({
            today_sales: Number(response.data.today_sales || 0),
            today_expenses: Number(response.data.today_expenses || 0),
            today_net: Number(response.data.today_net || 0),
            today_purchases: Number(response.data.today_purchases || 0),
            month_sales: Number(response.data.month_sales || 0),
            month_expenses: Number(response.data.month_expenses || 0),
            month_purchases: Number(response.data.month_purchases || 0),
            customer_receivable: Number(response.data.customer_receivable || 0),
            supplier_payable: Number(response.data.supplier_payable || 0),
            draft_audits_count: Number(response.data.draft_audits_count || 0),
            shop_type_name: response.data.shop_type_name || null,
            low_stock_count: Number(response.data.low_stock_count || 0),
            total_products: Number(response.data.total_products || 0),
            subscription: response.data.subscription || null,
          });
        }
      } catch (exception) {
        setError(exception instanceof Error ? exception.message : 'Could not load today’s summary.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        refreshOfflineCount();
      }
    },
    [refreshOfflineCount, shop, token],
  );

  async function handleSyncOffline() {
    if (syncingOffline) {
      return;
    }
    setSyncingOffline(true);
    setError('');
    try {
      await flushOfflineQueue(token);
      await refreshOfflineCount();
      await loadDashboard(true);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Could not sync offline entries.');
    } finally {
      setSyncingOffline(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    refreshOfflineCount();
  }, [loadDashboard, refreshOfflineCount]);

  if (!shop) {
    return (
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ShopRequiredCard
          title="No Shop Assigned"
          copy="Create or link a shop to track your daily sales, expenses, and stock."
        />
      </ScrollView>
    );
  }

  const subStatus = (data.subscription?.status || '').toLowerCase();
  const subPlanName = data.subscription?.plan_name || 'Plan';
  const subEndsAt = data.subscription?.ends_at ? formatDisplayDate(data.subscription.ends_at) : null;
  const subDaysLeft = data.subscription?.days_remaining;
  const isOwner = role === 'owner';
  const netPositive = data.today_net >= 0;
  const draftAudits = Number(data.draft_audits_count || 0);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} tintColor={colors.primary} />
      }>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{t('Today’s Summary', 'Aaj ka Hisaab', 'آج کا خلاصہ')}</Text>
          <Text style={styles.subtitle}>
            {user.name.split(' ')[0]}
            {data.shop_type_name ? ` · ${data.shop_type_name}` : ''}
          </Text>
        </View>

        {subStatus ? (
          <Pressable
            onPress={() => (isOwner ? onNavigate('subscription') : undefined)}
            style={[
              styles.subPill,
              subStatus === 'active' || subStatus === 'trial'
                ? styles.subActive
                : subStatus === 'expired' || subStatus === 'cancelled'
                ? styles.subDanger
                : styles.subWarn,
            ]}>
            <Text
              style={[
                styles.subPillText,
                subStatus === 'active' || subStatus === 'trial'
                  ? styles.subActiveText
                  : subStatus === 'expired' || subStatus === 'cancelled'
                  ? styles.subDangerText
                  : styles.subWarnText,
              ]}>
              {subPlanName} · {subStatus.toUpperCase()}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <Message type="error" text={error} /> : null}

      {pendingOfflineCount > 0 ? (
        <Pressable
          onPress={handleSyncOffline}
          disabled={syncingOffline}
          style={styles.syncBanner}>
          <Text style={styles.syncBannerText}>
            {syncingOffline
              ? t('Syncing offline entries...', 'Offline indrajaat bheje ja rahe hain...', 'آف لائن اندراجات سنک ہو رہے ہیں...')
              : `${pendingOfflineCount} ${t(
                  pendingOfflineCount === 1 ? 'offline entry pending · Sync Now' : 'offline entries pending · Sync Now',
                  'offline indrajaat baqi · Abhi Bhejein',
                  'آف لائن اندراجات باقی · ابھی سنک کریں',
                )}`}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.hisaabCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.hisaabLabel}>{t('Today’s Net Cash', 'Aaj ki Khalis Naqdi', 'آج کی خالص نقدی')}</Text>
          {loading ? <Loader size="small" /> : null}
        </View>
        <Text style={[styles.hisaabNet, !netPositive && styles.redText]}>{formatPKR(data.today_net)}</Text>

        <View style={styles.triRow}>
          <Pressable onPress={() => onNavigate('sales')} style={[styles.triBox, styles.greenBox]}>
            <Text style={styles.triLabel}>{t('Today Sales', 'Aaj ki Bikri', 'آج کی فروخت')}</Text>
            <Text style={styles.greenVal} numberOfLines={1}>
              {formatPKR(data.today_sales)}
            </Text>
          </Pressable>
          <Pressable onPress={() => onNavigate('expenses')} style={[styles.triBox, styles.redBox]}>
            <Text style={styles.triLabel}>{t('Today Expenses', 'Aaj ka Kharcha', 'آج کے اخراجات')}</Text>
            <Text style={styles.redVal} numberOfLines={1}>
              {formatPKR(data.today_expenses)}
            </Text>
          </Pressable>
          <Pressable onPress={() => onNavigate('purchases')} style={[styles.triBox, styles.amberBox]}>
            <Text style={styles.triLabel}>{t('Today Purchases', 'Aaj ki Khareedari', 'آج کی خریداری')}</Text>
            <Text style={styles.amberVal} numberOfLines={1}>
              {formatPKR(data.today_purchases)}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.quickGrid}>
        <Pressable onPress={() => onNavigate('sales')} style={[styles.quickBtn, styles.quickSale]}>
          <Text style={styles.quickBtnLight}>{t('+ Sale', '+ Bikri', '+ فروخت')}</Text>
        </Pressable>
        <Pressable onPress={() => onNavigate('purchases')} style={[styles.quickBtn, styles.quickPurchase]}>
          <Text style={styles.quickPurchaseText}>{t('+ Purchase', '+ Khareedari', '+ خریداری')}</Text>
        </Pressable>
        <Pressable onPress={() => onNavigate('expenses')} style={[styles.quickBtn, styles.quickExpense]}>
          <Text style={styles.quickExpenseText}>{t('+ Expense', '+ Kharcha', '+ خرچ')}</Text>
        </Pressable>
        <Pressable onPress={() => onNavigate('khata')} style={[styles.quickBtn, styles.quickKhata]}>
          <Text style={styles.quickKhataText}>{t('+ Ledger', '+ Khata', '+ کھاتہ')}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('Ledger & Stock Snapshot', 'Khata aur Maal ka Jaiza', 'کھاتہ اور اسٹاک کا جائزہ')}</Text>
        <View style={styles.grid}>
          <Pressable onPress={() => onNavigate('khata')} style={[styles.tile, styles.greenBox]}>
            <Text style={styles.tileLabel}>{t('Total Receivable', 'Kul Lena Hai', 'کل وصولی (گاہک)')}</Text>
            <Text style={styles.greenVal} numberOfLines={1}>
              {formatPKR(data.customer_receivable)}
            </Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('khata')} style={[styles.tile, styles.redBox]}>
            <Text style={styles.tileLabel}>{t('Total Payable', 'Kul Dena Hai', 'کل بقایا (سپلائر)')}</Text>
            <Text style={styles.redVal} numberOfLines={1}>
              {formatPKR(data.supplier_payable)}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onNavigate('products')}
            style={[styles.tile, data.low_stock_count > 0 && styles.amberBox]}>
            <Text style={styles.tileLabel}>{t('Low Stock / Total', 'Kam Maal / Kul', 'کم اسٹاک / کل')}</Text>
            <Text style={[styles.tileVal, data.low_stock_count > 0 && styles.amberVal]}>
              {data.low_stock_count} / {data.total_products}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onNavigate('stockAudits')}
            style={[styles.tile, draftAudits > 0 && styles.amberBox]}>
            <Text style={styles.tileLabel}>{t('Draft Stock Audits', 'Adhoori Maal Ginti', 'نامکمل اسٹاک گنتی')}</Text>
            <Text style={[styles.tileVal, draftAudits > 0 && styles.amberVal]}>
              {draftAudits > 0 ? `${draftAudits} ${t('Pending', 'Baqi', 'باقی')}` : t('All Clear', 'Sab Theek', 'سب درست')}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('This Month', 'Is Mahine', 'اس مہینے')}</Text>
        <View style={styles.triRow}>
          <Pressable onPress={() => onNavigate('sales')} style={styles.monthBox}>
            <Text style={styles.triLabel}>{t('Sales', 'Bikri', 'فروخت')}</Text>
            <Text style={styles.greenVal} numberOfLines={1}>
              {formatPKR(data.month_sales)}
            </Text>
          </Pressable>
          <Pressable onPress={() => onNavigate('purchases')} style={styles.monthBox}>
            <Text style={styles.triLabel}>{t('Purchases', 'Khareedari', 'خریداری')}</Text>
            <Text style={styles.amberVal} numberOfLines={1}>
              {formatPKR(data.month_purchases)}
            </Text>
          </Pressable>
          <Pressable onPress={() => onNavigate('expenses')} style={styles.monthBox}>
            <Text style={styles.triLabel}>{t('Expenses', 'Kharcha', 'اخراجات')}</Text>
            <Text style={styles.redVal} numberOfLines={1}>
              {formatPKR(data.month_expenses)}
            </Text>
          </Pressable>
        </View>

        {subEndsAt ? (
          <Pressable
            onPress={() => (isOwner ? onNavigate('subscription') : undefined)}
            style={styles.subFooter}>
            <Text style={styles.subFooterText}>
              {t('Plan Ends', 'Plan Khatam', 'پلان کی آخری تاریخ')} {subEndsAt}
              {typeof subDaysLeft === 'number' ? ` · ${subDaysLeft} ${t('days left', 'din baqi', 'دن باقی')}` : ''}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 10,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  subPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  subActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  subWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  subDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  subPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  subActiveText: {
    color: colors.primary,
  },
  subWarnText: {
    color: '#B45309',
  },
  subDangerText: {
    color: '#B91C1C',
  },
  syncBanner: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F59E0B',
    alignItems: 'center',
  },
  syncBannerText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '900',
  },
  hisaabCard: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hisaabLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  hisaabNet: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  redText: {
    color: '#B91C1C',
  },
  triRow: {
    flexDirection: 'row',
    gap: 6,
  },
  triBox: {
    flex: 1,
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
  },
  monthBox: {
    flex: 1,
    borderRadius: 10,
    padding: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  greenBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  redBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  amberBox: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  triLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  greenVal: {
    color: '#047857',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  redVal: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  amberVal: {
    color: '#B45309',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  quickBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  quickSale: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  quickPurchase: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  quickExpense: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  quickKhata: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  quickBtnLight: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  quickPurchaseText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '900',
  },
  quickExpenseText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '900',
  },
  quickKhataText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '900',
  },
  card: {
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '48%',
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  tileLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  tileVal: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  subFooter: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  subFooterText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
});
