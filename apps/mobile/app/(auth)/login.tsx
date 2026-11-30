import { Link } from 'expo-router';
import { useState } from 'react';
import { messageOf } from '../../src/api/client';
import { useAuth } from '../../src/auth/AuthContext';
import { Button, ErrorText, Field, Muted, Screen, Title } from '../../src/components/ui';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>Iniciar sesión</Title>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <ErrorText>{error}</ErrorText>
      <Button title="Entrar" onPress={() => void submit()} loading={busy} disabled={!email || !password} />
      <Muted>¿No tenés cuenta?</Muted>
      <Link href="/register" style={{ color: '#1d6f5f', fontWeight: '600' }}>
        Crear cuenta
      </Link>
    </Screen>
  );
}
