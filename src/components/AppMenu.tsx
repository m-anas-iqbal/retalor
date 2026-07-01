import React from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {ModuleBadge} from './ModuleBadge';
import type {AppPage} from '../types/navigation';
import {colors} from '../theme/theme';

type MenuItem = {
  key: AppPage;
  label: string;
  hint: string;
  icon: string;
};

type Props = {
  visible: boolean;
  items: MenuItem[];
  activePage: AppPage;
  shopName?: string;
  userName: string;
  role: string;
  onSelect: (page: AppPage) => void;
  onLogout: () => void;
  onClose: () => void;
};

export function AppMenu({visible, items, activePage, shopName, userName, role, onSelect, onLogout, onClose}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.drawer} onPress={() => undefined}>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Navigation</Text>
            <Text style={styles.title}>{shopName || userName}</Text>
            <Text style={styles.copy}>{shopName ? `${role} access` : 'No shop assigned'}</Text>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {items.map(item => {
              const active = item.key === activePage;
              return (
                <Pressable key={item.key} onPress={() => onSelect(item.key)} style={[styles.item, active && styles.itemActive]}>
                  <ModuleBadge icon={item.icon} active={active} compact />
                  <View style={styles.textWrap}>
                    <Text style={[styles.itemLabel, active && styles.itemLabelActive]}>{item.label}</Text>
                    <Text style={[styles.itemHint, active && styles.itemHintActive]}>{item.hint}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={onLogout} style={styles.logoutButton}>
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.44)',
    justifyContent: 'flex-start',
  },
  drawer: {
    width: '86%',
    maxWidth: 340,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 54,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  header: {
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 12,
  },
  eyebrow: {
    color: colors.amber,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 8,
  },
  copy: {
    color: colors.muted,
    marginTop: 4,
    lineHeight: 19,
  },
  list: {
    gap: 8,
    paddingBottom: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  itemActive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  textWrap: {
    flex: 1,
  },
  itemLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  itemLabelActive: {
    color: colors.primaryDark,
  },
  itemHint: {
    color: colors.muted,
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
  },
  itemHintActive: {
    color: colors.primary,
  },
  footer: {
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: {
    color: colors.danger,
    fontWeight: '900',
  },
  closeButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});