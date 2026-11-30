import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Mis grupos' }} />
      <Stack.Screen name="groups/new" options={{ title: 'Nuevo grupo' }} />
      <Stack.Screen name="groups/[id]/index" options={{ title: 'Grupo' }} />
      <Stack.Screen name="groups/[id]/members" options={{ title: 'Miembros' }} />
      <Stack.Screen name="groups/[id]/expenses/new" options={{ title: 'Nuevo gasto' }} />
      <Stack.Screen name="groups/[id]/expenses/[expenseId]" options={{ title: 'Gasto' }} />
    </Stack>
  );
}
