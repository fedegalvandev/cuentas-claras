import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { queryClient } from '../src/lib/queryClient';
import { common } from '../src/styles/common.styles';

// Con sesión: se ve (app) y /join. Sin sesión: solo (auth). Expo Router redirige solo al cambiar el guard.
function RootStack() {
  const { token, loading } = useAuth();
  if (loading) {
    return (
      <View style={common.centered}>
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="join" options={{ headerShown: true, title: 'Unirse con link' }} />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootStack />
      </AuthProvider>
    </QueryClientProvider>
  );
}
