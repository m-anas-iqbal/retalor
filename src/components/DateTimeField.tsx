import React, {useEffect, useState} from 'react';
import {Modal, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import {colors} from '../theme/theme';
import {formatDisplayDate, formatDisplayTime} from '../utils/format';

type Props = {
  label: string;
  value: string;
  mode: 'date' | 'time';
  onChange: (value: string) => void;
  placeholder?: string;
};

function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return new Date();
  }

  return new Date(year, month - 1, day);
}

function parseTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  return date;
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function DateTimeField({label, value, mode, onChange, placeholder}: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(mode === 'date' ? parseDate(value) : parseTime(value));

  useEffect(() => {
    if (!open) {
      setDraft(mode === 'date' ? parseDate(value) : parseTime(value));
    }
  }, [mode, open, value]);

  function openPicker() {
    const initialDate = mode === 'date' ? parseDate(value) : parseTime(value);

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode,
        is24Hour: true,
        onChange: (event: DateTimePickerEvent, selectedDate?: Date) => {
          if (event.type === 'set' && selectedDate) {
            onChange(mode === 'date' ? formatDate(selectedDate) : formatTime(selectedDate));
          }
        },
      });
      return;
    }

    setDraft(initialDate);
    setOpen(true);
  }

  function closePicker() {
    setOpen(false);
  }

  const displayValue = value
    ? mode === 'date'
      ? formatDisplayDate(value)
      : formatDisplayTime(value)
    : placeholder || 'Select value';

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={openPicker} style={styles.control}>
        <Text style={[styles.value, !value && styles.placeholder]}>{displayValue}</Text>
      </Pressable>

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="fade" onRequestClose={closePicker}>
          <Pressable style={styles.backdrop} onPress={closePicker}>
            <Pressable style={styles.sheet} onPress={() => undefined}>
              <DateTimePicker
                value={draft}
                mode={mode}
                display="spinner"
                onChange={(_, selectedDate) => {
                  if (!selectedDate) {
                    return;
                  }

                  setDraft(selectedDate);
                  onChange(mode === 'date' ? formatDate(selectedDate) : formatTime(selectedDate));
                }}
              />
              <Pressable onPress={closePicker} style={styles.doneButton}>
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 5,
    marginBottom: 10,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  control: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  value: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  placeholder: {
    color: '#94A3B8',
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
  },
  doneButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  doneText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
