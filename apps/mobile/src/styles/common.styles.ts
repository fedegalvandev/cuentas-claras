import { StyleSheet } from 'react-native';

// Layouts sueltos que se repiten en varias pantallas.
export const common = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  rowCenterBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flex1: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center' },
  endAligned: { justifyContent: 'flex-end' },
});
