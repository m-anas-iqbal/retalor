import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

type Props = {
  icon: string;
  active?: boolean;
  compact?: boolean;
};

const glyphMap: Record<string, string> = {
  'view-dashboard-outline': '▦',
  'account-outline': '◉',
  'storefront-outline': '⌂',
  'handshake-outline': '◎',
  'file-chart-outline': '◷',
  'credit-card-outline': '¤',
  'account-group-outline': '◍',
  'receipt-text-outline': '₹',
  'chart-bar': '↗',
  'cube-outline': '▣',
  menu: '⋯',
};

export function ModuleIcon({icon, active = false, compact = false}: Props) {
  const glyph = glyphMap[icon] || '•';

  return (
    <View style={[styles.wrap, compact && styles.compact, active ? styles.active : styles.inactive]}>
      <Text style={[styles.text, active && styles.textActive]}>{glyph}</Text>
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
    width: 30,
    height: 30,
  },
  active: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  inactive: {
    backgroundColor: '#F8FAFC',
    borderColor: colors.border,
  },
  text: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 16,
  },
  textActive: {
    color: '#FFFFFF',
  },
});