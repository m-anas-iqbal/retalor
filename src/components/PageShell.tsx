import React, {type ReactNode} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {copy ? <Text style={styles.copy}>{copy}</Text> : null}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 12,
    paddingBottom: 28,
  },
  header: {
    paddingHorizontal: 2,
    paddingTop: 2,
    paddingBottom: 2,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  copy: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
});
