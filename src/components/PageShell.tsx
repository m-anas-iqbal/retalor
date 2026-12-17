import React, {createContext, useCallback, useContext, useEffect, useRef, type ReactNode} from 'react';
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

type ScrollEndListener = () => void;

type ScrollEndContextValue = {
  subscribe: (listener: ScrollEndListener) => () => void;
};

const ScrollEndContext = createContext<ScrollEndContextValue>({
  subscribe: () => () => undefined,
});

export function useOnScrollEnd(callback: () => void) {
  const {subscribe} = useContext(ScrollEndContext);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    return subscribe(() => {
      callbackRef.current();
    });
  }, [subscribe]);
}

type Props = {
  title: string;
  copy?: string;
  shopName?: string;
  children: ReactNode;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onEndReached?: () => void;
  scrollEventThrottle?: number;
};

export function PageShell({
  title,
  shopName,
  children,
  onScroll,
  onEndReached,
  scrollEventThrottle = 200,
}: Props) {
  const listenersRef = useRef<Set<ScrollEndListener>>(new Set());
  const lastTriggerRef = useRef(0);

  const subscribe = useCallback((listener: ScrollEndListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScroll?.(event);

      const {layoutMeasurement, contentOffset, contentSize} = event.nativeEvent;
      if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 240) {
        const now = Date.now();
        if (now - lastTriggerRef.current >= 500) {
          lastTriggerRef.current = now;
          onEndReached?.();
          listenersRef.current.forEach(listener => listener());
        }
      }
    },
    [onEndReached, onScroll],
  );

  return (
    <ScrollEndContext.Provider value={{subscribe}}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={scrollEventThrottle}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{title}</Text>
            {shopName ? (
              <View style={styles.shopPill}>
                <Text style={styles.shopPillText} numberOfLines={1}>
                  {shopName}
                </Text>
              </View>
            ) : null}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScrollEndContext.Provider>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 8,
    paddingBottom: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    flexShrink: 1,
  },
  shopPill: {
    maxWidth: '50%',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  shopPillText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
});
