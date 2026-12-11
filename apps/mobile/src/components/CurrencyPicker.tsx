import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Currency } from '../api/types';
import { currencyPicker as styles } from '../styles/pickers.styles';
import { Button } from './ui';

const SUGGESTED = ['ARS', 'USD', 'EUR']; // quedan primeras en la lista; el resto sigue el orden original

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
  const insets = useSafeAreaInsets(); // se toma fuera del Modal: dentro, el SafeAreaView no siempre da el alto real
  const filtered = useMemo(() => {
    const rank = (code: string) => (SUGGESTED.indexOf(code) === -1 ? SUGGESTED.length : SUGGESTED.indexOf(code));
    const sorted = [...currencies].sort((a, b) => rank(a.code) - rank(b.code));
    const q = query.trim().toLowerCase();
    return q ? sorted.filter((c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : sorted;
  }, [query, currencies]);
  const current = currencies.find((c) => c.code === value);

  return (
    <>
      <Pressable style={styles.trigger} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text style={styles.triggerText}>
          {value}
          {current ? ` · ${current.symbol}` : ''} ▾
        </Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View
          style={[
            styles.modal,
            // Insets tomados fuera del Modal. El Modal no tiene header: alcanza con la barra de estado + aire.
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
          ]}
        >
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
                <Text style={styles.code}>{item.code}</Text>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.symbol}>{item.symbol}</Text>
              </Pressable>
            )}
          />
          <Button title="Cerrar" variant="secondary" onPress={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}
