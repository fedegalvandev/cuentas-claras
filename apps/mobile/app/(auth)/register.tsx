import { useState } from 'react';
import { messageOf } from '../../src/api/client';
import { useAuth } from '../../src/auth/AuthContext';
import { Button, ErrorText, Field, Screen, Title } from '../../src/components/ui';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signUp(email.trim(), password, displayName.trim());
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>Crear cuenta</Title>
      <Field
        label="Nombre (2 a 40 caracteres)"
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="words"
        maxLength={40}
      />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
      <Field label="Contraseña (mínimo 8 caracteres)" value={password} onChangeText={setPassword} secureTextEntry />
      <ErrorText>{error}</ErrorText>
      <Button
        title="Registrarme"
        onPress={() => void submit()}
        loading={busy}
        disabled={displayName.trim().length < 2 || !email || password.length < 8}
      />
    </Screen>
  );
}
