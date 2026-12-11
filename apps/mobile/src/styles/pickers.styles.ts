import { StyleSheet } from 'react-native';
import { colors } from './theme';

// Estilos de los pickers (moneda, fecha, adjunto).
const trigger = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: 10,
  padding: 12,
  backgroundColor: '#fff',
} as const;

export const currencyPicker = StyleSheet.create({
  trigger,
  triggerText: { fontSize: 16, color: colors.text },
  modal: { flex: 1, backgroundColor: colors.bg, gap: 10, paddingHorizontal: 16 },
  search: { ...trigger, fontSize: 16 },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  code: { fontWeight: '600', width: 52 },
  name: { flex: 1, color: colors.text },
  symbol: { color: colors.muted },
});

export const dateField = StyleSheet.create({
  wrap: { gap: 4 },
  trigger,
  text: { fontSize: 16, color: colors.text },
});

export const attachmentPicker = StyleSheet.create({
  wrap: { gap: 8 },
  preview: { width: '100%', height: 180, borderRadius: 10 },
});
