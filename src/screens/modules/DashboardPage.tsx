import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {getDashboardApi} from '../../api/dashboard';
import {Loader} from '../../components/Loader';
import {Message} from '../../components/FormControls';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {colors} from '../../theme/theme';
import type {Shop, User} from '../../types/api';
import type {AppPage} from '../../types/navigation';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  role: string;
  onNavigate: (page: AppPage) => void;
};

type DashboardData = {
  today_sales: number;
  today_expenses: number;
  today_net: number;
  month_sales: number;
  month_expenses: number;
  low_stock_count: number;
  total_products: number;
  subscription?: {
    status?: string;
    plan_name?: string | null;
    plan?: {name?: string | null};
    ends_at?: string | null;
    days_remaining?: number | null;
  } | null;
};

const emptyData: DashboardData = {
  today_sales: 0,
  today_expenses: 0,
  today_net: 0,
  month_sales: 0,
  month_expenses: 0,
  low_stock_count: 0,
  total_products: 0,
  subscription: null,
};

function formatRs(value: number | string | undefined) {
  return `Rs ${Number(value || 0).toLocaleString('en-US', {maximumFractionDigits: 0})}`;
}

export function DashboardPage({token, user, shop, role, onNavigate}: Props) {
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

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
            month_sales: Number(response.data.month_sales || 0),
            month_expenses: Number(response.data.month_expenses || 0),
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
      }
    },
    [shop, token],
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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
  const subPlanName = data.subscription?.plan?.name || data.subscription?.plan_name || 'Plan';
  const isOwner = role === 'owner';
  const netPositive = data.today_net >= 0;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} tintColor={colors.primary} />
      }>
      <View style={styles.greetingRow}>
        <View style={styles.greetingText}>
          <Text style={styles.greetingTitle}>Aaj ka Hisaab</Text>
          <Text style={styles.greetingCopy}>Salam {user.name.split(' ')[0]} · Today’s shop summary</Text>
        </View>

        {subStatus ? (
          <Pressable
            onPress={() => (isOwner ? onNavigate('subscription') : undefined)}
            style={[
              styles.subPill,
              subStatus === 'active'
                ? styles.subActive
                : subStatus === 'expired' || subStatus === 'cancelled'
                ? styles.subDanger
                : styles.subWarn,
            ]}>
            <Text
              style={[
                styles.subPillText,
                subStatus === 'active'
                  ? styles.subActiveText
                  : subStatus === 'expired' || subStatus === 'cancelled'
                  ? styles.subDangerText
                  : styles.subWarnText,
              ]}>
              {subPlanName}: {subStatus.toUpperCase()}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <Message type="error" text={error} /> : null}

      <View style={styles.hisaabCard}>
        <View style={styles.hisaabTop}>
          <Text style={styles.hisaabLabel}>Today’s Net Cash</Text>
          {loading ? <Loader size="small" /> : null}
        </View>
        <Text style={[styles.hisaabNet, !netPositive && styles.hisaabNetDanger]}>
          {formatRs(data.today_net)}
        </Text>

        <View style={styles.splitRow}>
          <Pressable onPress={() => onNavigate('sales')} style={[styles.splitBox, styles.salesBox]}>
            <Text style={styles.splitLabel}>Today’s Sales</Text>
            <Text style={styles.salesValue}>{formatRs(data.today_sales)}</Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('expenses')} style={[styles.splitBox, styles.expenseBox]}>
            <Text style={styles.splitLabel}>Today’s Expenses</Text>
            <Text style={styles.expenseValue}>{formatRs(data.today_expenses)}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Pressable
          onPress={() => onNavigate('sales')}
          style={({pressed}) => [styles.actionBtn, styles.actionSale, pressed && styles.pressed]}>
          <Text style={styles.actionSaleText}>+ Add Sale</Text>
          <Text style={styles.actionSaleHint}>Record today’s cash</Text>
        </Pressable>

        <Pressable
          onPress={() => onNavigate('expenses')}
          style={({pressed}) => [styles.actionBtn, styles.actionExpense, pressed && styles.pressed]}>
          <Text style={styles.actionExpenseText}>+ Add Expense</Text>
          <Text style={styles.actionExpenseHint}>Bill, rent, or daily cost</Text>
        </Pressable>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Stock & Month Overview</Text>
        <View style={styles.statsGrid}>
          <Pressable onPress={() => onNavigate('products')} style={styles.statTile}>
            <Text style={styles.statLabel}>Total Products</Text>
            <Text style={styles.statValue}>{data.total_products}</Text>
            <Text style={styles.statHint}>Tap to view stock</Text>
          </Pressable>

          <Pressable
            onPress={() => onNavigate('products')}
            style={[styles.statTile, data.low_stock_count > 0 && styles.lowStockTile]}>
            <Text style={[styles.statLabel, data.low_stock_count > 0 && styles.lowStockLabel]}>Low Stock Alert</Text>
            <Text style={[styles.statValue, data.low_stock_count > 0 && styles.lowStockValue]}>
              {data.low_stock_count}
            </Text>
            <Text style={[styles.statHint, data.low_stock_count > 0 && styles.lowStockLabel]}>
              {data.low_stock_count > 0 ? 'Items running low' : 'All stock healthy'}
            </Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('sales')} style={styles.statTile}>
            <Text style={styles.statLabel}>This Month Sales</Text>
            <Text style={[styles.statValue, styles.greenText]} numberOfLines={1}>
              {formatRs(data.month_sales)}
            </Text>
          </Pressable>

          <Pressable onPress={() => onNavigate('expenses')} style={styles.statTile}>
            <Text style={styles.statLabel}>This Month Expenses</Text>
            <Text style={[styles.statValue, styles.redText]} numberOfLines={1}>
              {formatRs(data.month_expenses)}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingBottom: 28,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  greetingText: {
    flex: 1,
    minWidth: 160,
  },
  greetingTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
  },
  greetingCopy: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  subPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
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
    fontSize: 11,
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
  hisaabCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  hisaabTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hisaabLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  hisaabNet: {
    color: colors.primary,
    fontSize: 30,
    fontWeight: '900',
  },
  hisaabNetDanger: {
    color: '#B91C1C',
  },
  splitRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  splitBox: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  salesBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  expenseBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  splitLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  salesValue: {
    color: '#047857',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  expenseValue: {
    color: '#B91C1C',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 68,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionSale: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  actionExpense: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  actionSaleText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  actionSaleHint: {
    color: '#D1FAE5',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  actionExpenseText: {
    color: '#B91C1C',
    fontSize: 16,
    fontWeight: '900',
  },
  actionExpenseHint: {
    color: '#991B1B',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  pressed: {
    opacity: 0.86,
    transform: [{scale: 0.99}],
  },
  sectionCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '48%',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  lowStockTile: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  lowStockLabel: {
    color: '#B45309',
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  lowStockValue: {
    color: '#B45309',
  },
  statHint: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  greenText: {
    color: '#047857',
  },
  redText: {
    color: '#B91C1C',
  },
});
