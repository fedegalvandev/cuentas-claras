import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { messageOf } from '../src/api/client';
import { groupsApi } from '../src/api/endpoints';
import { Button, ErrorText, Field, Muted, Screen } from '../src/components/ui';
import { extractToken } from '../src/lib/money';

export default function JoinScreen() {
  // Si la app se abrió desde el deep link, el token llega como parámetro; si no, se pega a mano.
  const params = useLocalSearchParams<{ token?: string }>();
  const [value, setValue] = useState(params.token ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const group = await groupsApi.join(extractToken(value));
      router.replace({ pathname: '/groups/[id]', params: { id: group.id } });
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Muted>Pegá el link de invitación (o el código) que te compartieron.</Muted>
      <Field label="Link o código" value={value} onChangeText={setValue} multiline />
      <ErrorText>{error}</ErrorText>
      <Button
        title="Unirme al grupo"
        onPress={() => void submit()}
        loading={busy}
        disabled={value.trim().length < 10}
      />
    </Screen>
  );
}
