import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../../theme/theme';
import type {AuthRoute} from '../../types/navigation';
import {useLang} from '../../utils/i18n';

export function AuthLinks({navigate}: {navigate: (route: AuthRoute) => void}) {
  const {t} = useLang();

  return (
    <View style={styles.wrap}>
      <Text style={styles.link} onPress={() => navigate('login')}>{t('Login', 'Login')}</Text>
      <Text style={styles.dot}>/</Text>
      <Text style={styles.link} onPress={() => navigate('shopRegister')}>{t('Register Shop', 'Dukaan Register')}</Text>
      <Text style={styles.dot}>/</Text>
      <Text style={styles.link} onPress={() => navigate('forgotPassword')}>{t('Forgot Password', 'Password Bhool Gaye')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginTop: 18,
  },
  link: {
    color: colors.primary,
    fontWeight: '800',
  },
  dot: {
    color: colors.muted,
  },
});