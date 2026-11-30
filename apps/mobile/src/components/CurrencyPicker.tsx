import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Currency } from '../api/types';
import { Button, colors } from './ui';

/** Selector de moneda: botón que abre una lista con búsqueda (código o nombre). */
export function CurrencyPicker({
  value,
  currencies,
  onChange,
}: {
  value: string;
  currencies: Currency[];
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? currencies.filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q))
      : currencies;
  }, [query, currencies]);
  const current = currencies.find((c) => c.code === value);

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text style={{ fontSize: 16, color: colors.text }}>
          {value}
          {current ? ` · ${current.symbol}` : ''} ▾
        </Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 16, gap: 10 }}>
          <TextInput
            style={styles.search}
            placeholder="Buscar moneda (ARS, dólar…)"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
          />
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={styles.row}
                onPress={() => {
                  onChange(item.code);
                  setOpen(false);
                  setQuery('');
                }}
              >
                <Text style={{ fontWeight: '600', width: 52 }}>{item.code}</Text>
                <Text style={{ flex: 1, color: colors.text }}>{item.name}</Text>
                <Text style={{ color: colors.muted }}>{item.symbol}</Text>
              </Pressable>
            )}
          />
          <Button title="Cerrar" variant="secondary" onPress={() => setOpen(false)} />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, backgroundColor: '#fff' },
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
