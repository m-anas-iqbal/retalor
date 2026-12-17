import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors} from '../../theme/theme';
import type {AuthRoute} from '../../types/navigation';
import {useLang} from '../../utils/i18n';

type Props = {
  navigate: (route: AuthRoute) => void;
  currentRoute: AuthRoute;
};

type LinkItem = {
  route: AuthRoute;
  label: string;
  accent?: boolean;
};

export function AuthLinks({navigate, currentRoute}: Props) {
  const {t} = useLang();

  const allItems: LinkItem[] = [
    {
      route: 'login',
      label:
        currentRoute === 'forgotPassword' || currentRoute === 'resetPassword'
          ? t('Back to Sign In', 'Wapas Dakhila', 'لاگ ان پر واپس جائیں')
          : t('Sign In', 'Dakhil Hon', 'لاگ ان کریں'),
      accent: true,
    },
    {
      route: 'shopRegister',
      label: t('Register Shop', 'Nayi Dukaan Banayein', 'نئی دکان رجسٹر کریں'),
      accent: currentRoute === 'login',
    },
    {
      route: 'forgotPassword',
      label:
        currentRoute === 'resetPassword'
          ? t('Resend Code', 'Code Dobara Bhejein', 'کوڈ دوبارہ بھیجیں')
          : t('Forgot Password?', 'Khufiya Lafz Bhool Gaye?', 'پاس ورڈ بھول گئے؟'),
    },
  ];

  const items = allItems.filter(item => {
    if (item.route === currentRoute) {
      return false;
    }
    if (currentRoute === 'resetPassword' && item.route === 'shopRegister') {
      return false;
    }
    return true;
  });

  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.divider} />
      <View style={styles.row}>
        {items.map(item => (
          <Pressable
            key={item.route}
            onPress={() => navigate(item.route)}
            style={({pressed}) => [
              styles.pill,
              item.accent && styles.pillAccent,
              pressed && styles.pillPressed,
            ]}>
            <Text style={[styles.label, item.accent && styles.labelAccent]} numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    flex: 1,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  pillAccent: {
    borderColor: '#A7F3D0',
    backgroundColor: colors.successSoft,
  },
  pillPressed: {
    opacity: 0.72,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  labelAccent: {
    color: colors.primaryDark,
  },
});
