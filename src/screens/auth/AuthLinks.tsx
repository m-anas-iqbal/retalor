import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../../theme/theme';
import type {AuthRoute} from '../../types/navigation';

export function AuthLinks({navigate}: {navigate: (route: AuthRoute) => void}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.link} onPress={() => navigate('login')}>Login</Text>
      <Text style={styles.dot}>/</Text>
      <Text style={styles.link} onPress={() => navigate('shopRegister')}>Register Shop</Text>
      <Text style={styles.dot}>/</Text>
      <Text style={styles.link} onPress={() => navigate('forgotPassword')}>Forgot</Text>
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