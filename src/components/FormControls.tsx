import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';
import {colors} from '../theme/theme';
import {Loader} from './Loader';

export function Field({label, ...props}: TextInputProps & {label: string}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#94A3B8"
        style={styles.input}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary';
}) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({pressed}) => [
        styles.button,
        !isPrimary && styles.secondary,
        pressed && !loading && styles.pressed,
        loading && styles.disabled,
      ]}>
      {loading ? (
        <Loader text="Please wait" tone={isPrimary ? 'light' : 'dark'} inline />
      ) : (
        <Text style={[styles.buttonText, !isPrimary && styles.secondaryText]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Message({type, text}: {type: 'error' | 'success'; text: string}) {
  return (
    <View style={[styles.message, type === 'error' ? styles.error : styles.success]}>
      <Text style={[styles.messageText, type === 'error' ? styles.errorText : styles.successText]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 5,
    marginBottom: 10,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#FFFFFF',
  },
  button: {
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginTop: 2,
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 1,
  },
  pressed: {
    opacity: 0.86,
    transform: [{scale: 0.99}],
  },
  disabled: {
    opacity: 0.78,
  },
  secondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryText: {
    color: colors.primary,
  },
  message: {
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
  },
  error: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: '#A7F3D0',
  },
  messageText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  errorText: {
    color: colors.danger,
  },
  successText: {
    color: colors.primary,
  },
});