import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, toDateString } from '../lib/money';
import { colors } from './ui';

/** Fecha del gasto: por defecto hoy; el date picker permite cargar gastos de otro día. */
export function DateField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const [show, setShow] = useState(false);

  const handle = (_: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setShow(false); // en Android el picker es un diálogo que se cierra solo
    if (picked) onChange(picked);
  };

  return (
    <View style={{ gap: 4 }}>
      <Pressable style={styles.trigger} onPress={() => setShow((s) => !s)} accessibilityRole="button">
        <Text style={{ fontSize: 16, color: colors.text }}>📅 {formatDate(toDateString(value))}</Text>
      </Pressable>
      {show && <DateTimePicker value={value} mode="date" maximumDate={new Date()} onChange={handle} />}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, backgroundColor: '#fff' },
});
