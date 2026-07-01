import React, {useMemo, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/theme';

export type SelectOption = {
  label: string;
  value: string;
  hint?: string;
};

type Props = {
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  emptyLabel?: string;
};

export function SelectField({label, placeholder = 'Select one', value, options, onChange, emptyLabel = 'No options available'}: Props) {
  const [open, setOpen] = useState(false);

  const selected = useMemo(() => options.find(option => option.value === value) || null, [options, value]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => setOpen(true)} style={styles.control}>
        <Text style={[styles.controlText, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Text style={styles.chevron}>⌄</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Text style={styles.sheetCopy}>{selected ? `Current: ${selected.label}` : placeholder}</Text>
            </View>

            {options.length ? (
              <ScrollView contentContainerStyle={styles.options} showsVerticalScrollIndicator={false}>
                {options.map(option => {
                  const active = option.value === value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                      style={[styles.option, active && styles.optionActive]}>
                      <View style={styles.optionTextWrap}>
                        <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{option.label}</Text>
                        {option.hint ? <Text style={[styles.optionHint, active && styles.optionHintActive]}>{option.hint}</Text> : null}
                      </View>
                      {active ? <Text style={styles.optionTick}>✓</Text> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>{emptyLabel}</Text>
              </View>
            )}

            <Pressable onPress={() => setOpen(false)} style={styles.closeButton}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 7,
    marginBottom: 14,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  control: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  controlText: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  placeholder: {
    color: '#94A3B8',
    fontWeight: '700',
  },
  chevron: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '900',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.44)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  sheet: {
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    maxHeight: '72%',
  },
  sheetHeader: {
    marginBottom: 10,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  sheetCopy: {
    color: colors.muted,
    marginTop: 4,
    lineHeight: 18,
  },
  options: {
    gap: 8,
    paddingBottom: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#A7F3D0',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  optionLabelActive: {
    color: colors.primary,
  },
  optionHint: {
    color: colors.muted,
    marginTop: 2,
    fontSize: 12,
    fontWeight: '700',
  },
  optionHintActive: {
    color: colors.primary,
  },
  optionTick: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '900',
  },
  emptyState: {
    paddingVertical: 16,
  },
  emptyText: {
    color: colors.muted,
    textAlign: 'center',
  },
  closeButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});