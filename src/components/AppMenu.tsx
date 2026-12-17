import React, {useMemo} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {ModuleBadge} from './ModuleBadge';
import type {AppPage} from '../types/navigation';
import {colors} from '../theme/theme';
import {useLang} from '../utils/i18n';

export type MenuSectionKey = 'daily' | 'team' | 'account';

export type MenuItem = {
  key: AppPage;
  label: string;
  hint: string;
  icon: string;
  section: MenuSectionKey;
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
  const {lang, setLang, t} = useLang();

  const groupedSections = useMemo(
    () =>
      [
        {key: 'daily' as MenuSectionKey, title: t('Daily Business', 'Rozana Karobar', 'روزانہ کاروبار')},
        {key: 'team' as MenuSectionKey, title: t('Team & Partners', 'Amla aur Hissedar', 'عملہ اور شراکت دار')},
        {key: 'account' as MenuSectionKey, title: t('Shop & Account', 'Dukaan aur Khata', 'دکان اور اکاؤنٹ')},
      ]
        .map(section => ({
          ...section,
          items: items.filter(item => item.section === section.key),
        }))
        .filter(section => section.items.length > 0),
    [items, t],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.drawer} onPress={() => undefined}>
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={styles.headerInfo}>
                <Text style={styles.title} numberOfLines={1}>
                  {shopName || userName}
                </Text>
                <Text style={styles.copy}>
                  {shopName ? `${userName} · ${role}` : t('No shop assigned', 'Koi dukaan munsalik nahi', 'کوئی دکان منسلک نہیں')}
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeIconButton} accessibilityLabel="Close menu">
                <Text style={styles.closeIconText}>✕</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {groupedSections.map(section => (
              <View key={section.key} style={styles.sectionBlock}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <View style={styles.sectionItems}>
                  {section.items.map(item => {
                    const active = item.key === activePage;
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => onSelect(item.key)}
                        style={[styles.item, active && styles.itemActive]}>
                        <ModuleBadge icon={item.icon} active={active} compact />
                        <View style={styles.textWrap}>
                          <Text style={[styles.itemLabel, active && styles.itemLabelActive]}>{item.label}</Text>
                          <Text style={[styles.itemHint, active && styles.itemHintActive]}>{item.hint}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            
            <View style={styles.langRow}>
              <Text style={styles.langLabel}>{t('Language', 'Zaban', 'زبان')}</Text>
              <View style={styles.langSegment}>
                <Pressable
                  onPress={() => setLang('en')}
                  style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}>
                  <Text style={[styles.langBtnText, lang === 'en' && styles.langBtnTextActive]}>English</Text>
                </Pressable>
                <Pressable
                  onPress={() => setLang('roman')}
                  style={[styles.langBtn, lang === 'roman' && styles.langBtnActive]}>
                  <Text style={[styles.langBtnText, lang === 'roman' && styles.langBtnTextActive]}>Roman</Text>
                </Pressable>
                <Pressable
                  onPress={() => setLang('ur')}
                  style={[styles.langBtn, lang === 'ur' && styles.langBtnActive]}>
                  <Text style={[styles.langBtnText, lang === 'ur' && styles.langBtnTextActive]}>اردو</Text>
                </Pressable>
              </View>
            </View>
            <Pressable onPress={onLogout} style={styles.logoutButton}>
              <Text style={styles.logoutText}>{t('Sign Out', 'Bahar Niklein', 'لاگ آؤٹ')}</Text>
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
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-start',
  },
  drawer: {
    width: '86%',
    maxWidth: 340,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  header: {
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  copy: {
    color: colors.muted,
    marginTop: 3,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  closeIconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
    paddingBottom: 3,
    borderTopColor: '#F1F5F9',
  },
  langLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  langSegment: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  langBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  langBtnActive: {
    backgroundColor: colors.primary,
  },
  langBtnText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  langBtnTextActive: {
    color: '#FFFFFF',
  },
  list: {
    gap: 16,
    paddingBottom: 16,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
  },
  sectionItems: {
    gap: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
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
    fontSize: 14,
    fontWeight: '900',
  },
  itemLabelActive: {
    color: colors.primaryDark,
  },
  itemHint: {
    color: colors.muted,
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
  },
  itemHintActive: {
    color: colors.primary,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutButton: {
    minHeight: 46,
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
    fontSize: 14,
  },
});
