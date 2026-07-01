import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

export type TabItem = {
  key: string;
  label: string;
  hint?: string;
};

type Props = {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
};

export function FormTabs({items, activeKey, onChange}: Props) {
  return (
    <View style={styles.wrap}>
      {items.map(item => {
        const active = item.key === activeKey;
        return (
          <Pressable key={item.key} onPress={() => onChange(item.key)} style={[styles.tab, active && styles.tabActive]}>
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
            {item.hint ? <Text style={[styles.hint, active && styles.hintActive]}>{item.hint}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: 8,
    padding: 6,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 52,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  labelActive: {
    color: '#FFFFFF',
  },
  hint: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  hintActive: {
    color: '#D1FAE5',
  },
});