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
        <View style={styles.iconBadge}>
          <Image source={appIcon} style={styles.icon} resizeMode="contain" />
        </View>
        <View style={styles.brandCard}>
          <Brand size="lg" tone="default" />
        </View>
        <Text style={styles.title}>Simple daily hisaab for your shop.</Text>
        <Text style={styles.copy}>Sales, expenses, and stock in one easy place.</Text>
        <Loader text="Opening your shop" tone="light" inline />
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
  iconBadge: {
    width: 104,
    height: 104,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  icon: {
    width: 78,
    height: 78,
  },
  brandCard: {
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  title: {
    color: '#FFFFFF',
    maxWidth: 300,
    textAlign: 'center',
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
  },
  copy: {
    color: '#D1FAE5',
    textAlign: 'center',
    fontSize: 15,
    marginBottom: 8,
  },
});
