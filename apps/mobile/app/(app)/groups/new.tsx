import { router } from 'expo-router';
import { useState } from 'react';
import { messageOf } from '../../../src/api/client';
import { groupsApi } from '../../../src/api/endpoints';
import { CurrencyPicker } from '../../../src/components/CurrencyPicker';
import { Button, ErrorText, Field, Muted, Screen } from '../../../src/components/ui';
import { useCurrencies } from '../../../src/lib/hooks';

export default function NewGroupScreen() {
  const currencies = useCurrencies();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState('ARS');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const group = await groupsApi.create({
        name: name.trim(),
        description: description.trim() || undefined,
        defaultCurrency: currency,
      });
      router.replace({ pathname: '/groups/[id]', params: { id: group.id } });
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Field
        label="Nombre"
        value={name}
        onChangeText={setName}
        autoCapitalize="sentences"
        placeholder="Viaje a Bariloche"
        maxLength={120}
      />
      <Field
        label="Descripción (opcional)"
        value={description}
        onChangeText={setDescription}
        autoCapitalize="sentences"
        multiline
        maxLength={500}
      />
      <Muted>Moneda por defecto</Muted>
      <CurrencyPicker value={currency} currencies={currencies} onChange={setCurrency} />
      <ErrorText>{error}</ErrorText>
      <Button title="Crear grupo" onPress={() => void submit()} loading={busy} disabled={!name.trim()} />
    </Screen>
  );
}
