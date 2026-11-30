import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { messageOf } from '../../../../../src/api/client';
import type { GroupDetail } from '../../../../../src/api/types';
import { expensesApi, groupsApi } from '../../../../../src/api/endpoints';
import { AttachmentPicker, PickedFile } from '../../../../../src/components/AttachmentPicker';
import { CurrencyPicker } from '../../../../../src/components/CurrencyPicker';
import { DateField } from '../../../../../src/components/DateField';
import { Button, CheckRow, Chip, ErrorText, Field, Loading, Muted, Screen } from '../../../../../src/components/ui';
import { useAuth } from '../../../../../src/auth/AuthContext';
import { useCurrencies, useLoad } from '../../../../../src/lib/hooks';
import { normalizeAmountInput, toDateString } from '../../../../../src/lib/money';

export default function NewExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: group, loading, error: loadError } = useLoad(() => groupsApi.get(id));
  if (loading) return <Loading />;
  if (!group)
    return (
      <Screen>
        <ErrorText>{loadError}</ErrorText>
      </Screen>
    );
  // El formulario se monta recién con el grupo cargado: su estado inicial ya sale de ahí (sin effects).
  return <ExpenseForm key={group.id} groupId={id} group={group} />;
}

function ExpenseForm({ groupId: id, group }: { groupId: string; group: GroupDetail }) {
  const { user } = useAuth();
  const currencies = useCurrencies();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  // Por defecto: moneda del grupo, quien carga como pagador, y todos como participantes.
  const [currency, setCurrency] = useState(group.defaultCurrency);
  const [paidBy, setPaidBy] = useState(user!.id);
  const [splitAll, setSplitAll] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(group.members.map((m) => m.userId)));
  const [date, setDate] = useState(new Date()); // por defecto: hoy
  const [file, setFile] = useState<PickedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (userId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(userId)) next.add(userId);
      return next;
    });

  const submit = async () => {
    setError(null);
    const normalized = normalizeAmountInput(amount, currency, currencies);
    if (!normalized)
      return setError(
        `Monto inválido. Usá solo números, con hasta ${currencies.find((c) => c.code === currency)?.minorUnits ?? 2} decimales.`,
      );
    if (!splitAll && selected.size === 0) return setError('Elegí al menos un participante.');

    setBusy(true);
    try {
      const expense = await expensesApi.create(id, {
        description: description.trim(),
        amount: normalized,
        currency,
        paidByUserId: paidBy,
        splitMode: splitAll ? 'ALL' : 'SELECTED',
        participantUserIds: splitAll ? undefined : [...selected],
        expenseDate: toDateString(date),
      });
      if (file) {
        // El adjunto se sube aparte: si falla, el gasto ya quedó guardado.
        await expensesApi
          .upload(id, expense.id, file)
          .catch((e) =>
            Alert.alert(
              'Gasto guardado, pero el adjunto falló',
              `${messageOf(e)}\nPodés volver a intentarlo desde el detalle del gasto.`,
            ),
          );
      }
      router.back();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Field
        label="Descripción"
        value={description}
        onChangeText={setDescription}
        autoCapitalize="sentences"
        maxLength={200}
        placeholder="Cena en La Perla"
      />

      <Muted>Monto y moneda</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Monto"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="1500.50"
          />
        </View>
        <View style={{ justifyContent: 'flex-end' }}>
          <CurrencyPicker value={currency} currencies={currencies} onChange={setCurrency} />
        </View>
      </View>

      <Muted>¿Quién pagó?</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {group?.members.map((m) => (
          <Chip
            key={m.userId}
            label={m.displayName}
            selected={paidBy === m.userId}
            onPress={() => setPaidBy(m.userId)}
          />
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 16 }}>Dividir entre todos</Text>
        <Switch value={splitAll} onValueChange={setSplitAll} />
      </View>
      {!splitAll &&
        group?.members.map((m) => (
          <CheckRow
            key={m.userId}
            label={m.displayName}
            checked={selected.has(m.userId)}
            onToggle={() => toggle(m.userId)}
          />
        ))}

      <Muted>Fecha</Muted>
      <DateField value={date} onChange={setDate} />

      <AttachmentPicker file={file} onChange={setFile} />

      <ErrorText>{error}</ErrorText>
      <Button
        title="Guardar gasto"
        onPress={() => void submit()}
        loading={busy}
        disabled={!description.trim() || !amount}
      />
    </Screen>
  );
}
