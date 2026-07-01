import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {ModuleBadge} from '../../components/ModuleBadge';
import {colors} from '../../theme/theme';
import type {Shop, User} from '../../types/api';

type Props = {
  user: User;
  shop?: Shop;
  role: string;
};

export function DashboardPage({user, shop, role}: Props) {
  return (
    <PageShell
      title="Dashboard"
      copy={shop ? 'Use the quick tabs for main pages and the menu for the rest.' : 'Register a shop first to unlock business modules.'}>
      <View style={styles.grid}>
        <Stat label="Account" value="Active" icon="account-outline" />
        <Stat label="Role" value={role} icon="view-dashboard-outline" />
        <Stat label="Shop" value={shop?.name || 'Not assigned'} icon="storefront-outline" />
        <Stat label="User" value={user.name} icon="account-group-outline" />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Current Shop</Text>
        {shop ? (
          <View style={styles.details}>
            <Text style={styles.detail}>{shop.email || 'No shop email set'}</Text>
            <Text style={styles.detail}>{shop.phone || 'No shop phone set'}</Text>
            <Text style={styles.detail}>{shop.city || 'No city set'}</Text>
          </View>
        ) : (
          <ShopRequiredCard title="No Shop Assigned" copy="Create or link a shop to manage inventory, sales, expenses, employees, and investor reports." />
        )}
      </View>
    </PageShell>
  );
}

function Stat({label, value, icon}: {label: string; value: string; icon: string}) {
  return (
    <View style={styles.stat}>
      <ModuleBadge icon={icon} active />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  stat: {
    width: '48%',
    borderRadius: 18,
    padding: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  statValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  card: {
    borderRadius: 18,
    padding: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
  },
  details: {
    gap: 6,
  },
  detail: {
    color: colors.muted,
    lineHeight: 19,
  },
});