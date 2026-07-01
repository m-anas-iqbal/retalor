import React from 'react';
import {Image, SafeAreaView, StyleSheet, Text, View} from 'react-native';
import {Brand} from '../components/Brand';
import {Loader} from '../components/Loader';

const appIcon = require('../assets/retalors-app-icon.png');

export function SplashScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.glowOne} />
      <View style={styles.glowTwo} />
      <View style={styles.content}>
        <View style={styles.badgeWrap}>
          <View style={styles.iconBadge}>
            <Image source={appIcon} style={styles.icon} resizeMode="contain" />
          </View>
        </View>
        <View style={styles.brandCard}>
          <Brand size="lg" tone="light" />
        </View>
        <Text style={styles.title}>Retail stock, sales, and shop control.</Text>
        <Text style={styles.copy}>Preparing your Retalors workspace.</Text>
        <Loader text="Loading app" tone="light" inline />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#166A4F',
  },
  glowOne: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },
  glowTwo: {
    position: 'absolute',
    bottom: -100,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 18,
  },
  badgeWrap: {
    marginBottom: 0,
  },
  iconBadge: {
    width: 112,
    height: 112,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  icon: {
    width: 84,
    height: 84,
  },
  brandCard: {
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  title: {
    color: '#FFFFFF',
    maxWidth: 310,
    textAlign: 'center',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  copy: {
    color: '#D1FAE5',
    textAlign: 'center',
    fontSize: 15,
    marginBottom: 8,
  },
});