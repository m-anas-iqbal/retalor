import React from 'react';
import {Image, StyleSheet, View} from 'react-native';

type Props = {
  size?: 'sm' | 'lg';
  tone?: 'default' | 'light';
};

const logo = require('../assets/retalors-logo.png');
const logoLight = require('../assets/retalors-logo-light.png');

export function Brand({size = 'sm', tone = 'default'}: Props) {
  const large = size === 'lg';
  const source = tone === 'light' ? logoLight : logo;

  return (
    <View style={[styles.wrap, large && styles.wrapLarge]}>
      <Image source={source} style={[styles.logo, large && styles.logoLarge]} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'flex-start',
  },
  wrapLarge: {
    alignSelf: 'center',
  },
  logo: {
    width: 190,
    height: 48,
  },
  logoLarge: {
    width: 220,
    height: 58,
  },
});