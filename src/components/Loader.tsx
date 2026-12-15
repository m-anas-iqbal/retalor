import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

type Props = {
  text?: string;
  size?: 'small' | 'large';
  tone?: 'light' | 'dark';
  inline?: boolean;
};

export function Loader({text, size = 'small', tone = 'dark', inline = false}: Props) {
  return (
    <View style={[styles.wrap, inline && styles.inline]}>
      <ActivityIndicator size={size} color={tone === 'light' ? '#FFFFFF' : colors.primary} />
      {text ? <Text style={[styles.text, tone === 'light' && styles.lightText]}>{text}</Text> : null}
    </View>
  );
}

export function LoadingOverlay({text = 'Loading'}: {text?: string}) {
  return (
    <View style={styles.overlay}>
      <View style={styles.overlayCard}>
        <Loader text={text} size="large" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  inline: {
    flexDirection: 'row',
  },
  text: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  lightText: {
    color: '#FFFFFF',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.72)',
    zIndex: 20,
  },
  overlayCard: {
    minWidth: 132,
    borderRadius: 16,
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 5,
  },
});