import { StyleSheet } from 'react-native';
import { colors } from './theme';

// Estilos propios de cada pantalla (las rutas viven en app/, que expo-router trata como rutas: acá no).
export const groupsList = StyleSheet.create({
  groupName: { fontSize: 17, fontWeight: '600' },
});

export const group = StyleSheet.create({
  currencyCode: { fontWeight: '700', color: colors.primary },
  balanceText: { fontSize: 16 },
  expenseTitle: { fontSize: 16, fontWeight: '600', flex: 1 },
  expenseAmount: { fontSize: 16, fontWeight: '600' },
});

export const members = StyleSheet.create({
  member: { fontSize: 16 },
  linkUrl: { fontSize: 13 },
});

export const expenseNew = StyleSheet.create({
  switchLabel: { fontSize: 16 },
});

export const expenseDetail = StyleSheet.create({
  amount: { fontSize: 24, fontWeight: '700' },
  participant: { fontSize: 16 },
  attachment: { width: '100%', height: 320, borderRadius: 10 },
});

export const authLink = StyleSheet.create({
  link: { color: colors.primary, fontWeight: '600' },
});
