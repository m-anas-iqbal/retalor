import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

type Props = {
  icon: string;
  active?: boolean;
  compact?: boolean;
};

const badgeMap: Record<string, {label: string; wrap: any; text: any}> = {
  'view-dashboard-outline': {label: 'DB', wrap: null, text: null},
  'account-outline': {label: 'AC', wrap: null, text: null},
  'storefront-outline': {label: 'SH', wrap: null, text: null},
  'handshake-outline': {label: 'IN', wrap: null, text: null},
  'file-chart-outline': {label: 'RP', wrap: null, text: null},
  'credit-card-outline': {label: 'PL', wrap: null, text: null},
  'account-group-outline': {label: 'EM', wrap: null, text: null},
  'receipt-text-outline': {label: 'EX', wrap: null, text: null},
  'chart-bar': {label: 'SA', wrap: null, text: null},
  'cube-outline': {label: 'PR', wrap: null, text: null},
  'chart-box-outline': {label: 'SR', wrap: null, text: null},
  menu: {label: 'ME', wrap: null, text: null},
};

export function ModuleBadge({icon, active = false, compact = false}: Props) {
  const entry = badgeMap[icon] || badgeMap.menu;

  return (
    <View style={[styles.wrap, compact ? styles.compact : styles.large, active ? styles.active : styles.inactive]}>
      <Text style={[styles.text, active ? styles.textActive : styles.textInactive]}>{entry.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  compact: {
    width: 34,
    height: 34,
  },
  large: {
    width: 40,
    height: 40,
  },
  active: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  inactive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  text: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  textActive: {
    color: '#FFFFFF',
  },
  textInactive: {
    color: colors.primaryDark,
  },
});
