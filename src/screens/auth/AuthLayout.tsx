import React, {ReactNode} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Brand} from '../../components/Brand';
import {colors} from '../../theme/theme';
import {useLang} from '../../utils/i18n';

type Props = {
  eyebrow?: string;
  title: string;
  copy: string;
  children: ReactNode;
};

export function AuthLayout({eyebrow, title, copy, children}: Props) {
  const {lang, setLang, t} = useLang();
  const displayEyebrow = eyebrow || t('Shop Management', 'Dukaan ka Nizam', 'دکان کا انتظام');

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <View style={styles.accentTop} />
      <View style={styles.accentBottom} />
      <View style={styles.brandStrip}>
        <Brand />
        <View style={styles.langPill}>
          <Pressable
            onPress={() => setLang('en')}
            style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}>
            <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>English</Text>
          </Pressable>
          <Pressable
            onPress={() => setLang('roman')}
            style={[styles.langBtn, lang === 'roman' && styles.langBtnActive]}>
            <Text style={[styles.langText, lang === 'roman' && styles.langTextActive]}>Roman</Text>
          </Pressable>
          <Pressable
            onPress={() => setLang('ur')}
            style={[styles.langBtn, lang === 'ur' && styles.langBtnActive]}>
            <Text style={[styles.langText, lang === 'ur' && styles.langTextActive]}>اردو</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>{displayEyebrow}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.copy}>{copy}</Text>
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  accentTop: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#D1FAE5',
  },
  accentBottom: {
    position: 'absolute',
    bottom: -90,
    left: -90,
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: '#FEF3C7',
  },
  brandStrip: {
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
    gap: 2,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
  },
  langBtnActive: {
    backgroundColor: colors.primary,
  },
  langText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
  },
  langTextActive: {
    color: '#FFFFFF',
  },
  card: {
    borderRadius: 22,
    padding: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 5,
  },
  heading: {
    marginBottom: 18,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: '900',
    marginTop: 7,
  },
  copy: {
    color: colors.muted,
    lineHeight: 21,
    marginTop: 7,
  },
});