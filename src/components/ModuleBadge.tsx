import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

type Props = {
  icon: string;
  active?: boolean;
  compact?: boolean;
};

type BadgeConfig = {
  glyph: string;
  bg: string;
  border: string;
  fg: string;
};

const badgeMap: Record<string, BadgeConfig> = {
  'view-dashboard-outline': {glyph: '⌂', bg: '#ECFDF5', border: '#A7F3D0', fg: '#047857'},
  'chart-bar': {glyph: '↗', bg: '#ECFDF5', border: '#A7F3D0', fg: '#047857'},
  'cart-outline': {glyph: '⊞', bg: '#EFF6FF', border: '#BFDBFE', fg: '#1D4ED8'},
  'book-open-outline': {glyph: '☰', bg: '#FEF3C7', border: '#FDE68A', fg: '#B45309'},
  'receipt-text-outline': {glyph: '↘', bg: '#FEF2F2', border: '#FECACA', fg: '#B91C1C'},
  'cube-outline': {glyph: '◫', bg: '#FFFBEB', border: '#FDE68A', fg: '#B45309'},
  'tag-outline': {glyph: '#', bg: '#F0F9FF', border: '#BAE6FD', fg: '#0369A1'},
  'chart-box-outline': {glyph: '▤', bg: '#F0FDF4', border: '#BBF7D0', fg: '#15803D'},
  'clipboard-check-outline': {glyph: '✓', bg: '#ECFDF5', border: '#A7F3D0', fg: '#047857'},
  history: {glyph: '↺', bg: '#F5F3FF', border: '#DDD6FE', fg: '#6D28D9'},
  'account-group-outline': {glyph: '◎', bg: '#EFF6FF', border: '#BFDBFE', fg: '#1D4ED8'},
  'handshake-outline': {glyph: '◈', bg: '#FEF3C7', border: '#FDE68A', fg: '#B45309'},
  'file-chart-outline': {glyph: '◷', bg: '#ECFEFF', border: '#A5F3FC', fg: '#0E7490'},
  'credit-card-outline': {glyph: '★', bg: '#FFF7ED', border: '#FED7AA', fg: '#C2410C'},
  'storefront-outline': {glyph: '⛨', bg: '#ECFDF5', border: '#A7F3D0', fg: '#0F6B4B'},
  'account-outline': {glyph: '◉', bg: '#F1F5F9', border: '#CBD5E1', fg: '#334155'},
  menu: {glyph: '☰', bg: '#F1F5F9', border: '#CBD5E1', fg: '#334155'},
};

export function ModuleBadge({icon, active = false, compact = false}: Props) {
  const entry = badgeMap[icon] || badgeMap.menu;

  return (
    <View
      style={[
        styles.wrap,
        compact ? styles.compact : styles.large,
        active
          ? styles.active
          : {backgroundColor: entry.bg, borderColor: entry.border},
      ]}>
      <Text style={[styles.text, compact && styles.textCompact, active ? styles.textActive : {color: entry.fg}]}>
        {entry.glyph}
      </Text>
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
    width: 32,
    height: 32,
    borderRadius: 10,
  },
  large: {
    width: 40,
    height: 40,
  },
  active: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  text: {
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 20,
  },
  textCompact: {
    fontSize: 15,
    lineHeight: 18,
  },
  textActive: {
    color: '#FFFFFF',
  },
});
