import React, {type ReactNode} from 'react';
import {ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {colors} from '../theme/theme';

type Props = {
  title: string;
  copy?: string;
  children: ReactNode;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  scrollEventThrottle?: number;
};

export function PageShell({title, copy, children, onScroll, scrollEventThrottle}: Props) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={scrollEventThrottle}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        {copy ? <Text style={styles.copy}>{copy}</Text> : null}
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingBottom: 28,
  },
  card: {
    borderRadius: 18,
    padding: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 6,
  },
  copy: {
    color: colors.muted,
    lineHeight: 20,
  },
});