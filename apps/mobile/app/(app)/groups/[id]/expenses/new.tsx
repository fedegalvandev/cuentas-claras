import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, Switch, Text, View } from 'react-native';
import type { GroupDetail } from '../../../../../src/api/types';
import { AttachmentPicker, PickedFile } from '../../../../../src/components/AttachmentPicker';
import { CurrencyPicker } from '../../../../../src/components/CurrencyPicker';
import { DateField } from '../../../../../src/components/DateField';
import { FormField } from '../../../../../src/components/FormField';
import { Button, CheckRow, Chip, ErrorText, Loading, Muted, Screen } from '../../../../../src/components/ui';
import { useAuth } from '../../../../../src/auth/AuthContext';
import { normalizeAmountInput, toDateString } from '../../../../../src/lib/money';
import { queryError, useCreateExpense, useCurrencies, useGroup } from '../../../../../src/lib/queries';
import { ExpenseValues, expenseSchema } from '../../../../../src/lib/schemas';
import { common } from '../../../../../src/styles/common.styles';
import { expenseNew as styles } from '../../../../../src/styles/screens.styles';

export default function NewExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  if (group.isPending) return <Loading />;
  if (!group.data)
    return (
      <Screen>
        <ErrorText>{queryError(group)}</ErrorText>
      </Screen>
    );
  // El formulario se monta recién con el grupo cargado: su estado inicial ya sale de ahí (sin effects).
  return <ExpenseForm key={group.data.id} groupId={id} group={group.data} />;
}

function ExpenseForm({ groupId: id, group }: { groupId: string; group: GroupDetail }) {
  const { user } = useAuth();
  const currencies = useCurrencies();
  const create = useCreateExpense(id);
  const [file, setFile] = useState<PickedFile | null>(null); // el adjunto es opcional y no se valida
  const schema = useMemo(() => expenseSchema(currencies), [currencies]);

  const { control, handleSubmit } = useForm<ExpenseValues>({
    resolver: zodResolver(schema),
    // Por defecto: moneda del grupo, quien carga como pagador, todos como participantes y hoy como fecha.
    defaultValues: {
      description: '',
      amount: '',
      currency: group.defaultCurrency,
      paidByUserId: user!.id,
      splitAll: true,
      participantUserIds: group.members.map((m) => m.userId),
      expenseDate: new Date(),
    },
  });
  const splitAll = useWatch({ control, name: 'splitAll' });

  const submit = handleSubmit((v) => {
    const amount = normalizeAmountInput(v.amount, v.currency, currencies);
    if (!amount) return; // el schema ya lo rechazó; esto solo estrecha el tipo
    create.mutate(
      {
        input: {
          description: v.description,
          amount,
          currency: v.currency,
          paidByUserId: v.paidByUserId,
          splitMode: v.splitAll ? 'ALL' : 'SELECTED',
          participantUserIds: v.splitAll ? undefined : v.participantUserIds,
          expenseDate: toDateString(v.expenseDate),
        },
        file,
      },
      {
        onSuccess: ({ uploadError }) => {
          if (uploadError) {
            Alert.alert(
              'Gasto guardado, pero el adjunto falló',
              `${uploadError}\nPodés volver a intentarlo desde el detalle del gasto.`,
            );
          }
          router.back();
        },
      },
    );
  });

  return (
    <Screen>
      <FormField
        control={control}
        name="description"
        label="Descripción"
        autoCapitalize="sentences"
        maxLength={200}
        placeholder="Cena en La Perla"
      />

      <Muted>Monto y moneda</Muted>
      <View style={common.row}>
        <View style={common.flex1}>
          <FormField control={control} name="amount" label="Monto" keyboardType="decimal-pad" placeholder="1500.50" />
        </View>
        <View style={common.endAligned}>
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <CurrencyPicker value={field.value} currencies={currencies} onChange={field.onChange} />
            )}
          />
        </View>
      </View>

      <Muted>¿Quién pagó?</Muted>
      <Controller
        control={control}
        name="paidByUserId"
        render={({ field, fieldState }) => (
          <>
            <View style={common.rowWrap}>
              {group.members.map((m) => (
                <Chip
                  key={m.userId}
                  label={m.displayName}
                  selected={field.value === m.userId}
                  onPress={() => field.onChange(m.userId)}
                />
              ))}
            </View>
            <ErrorText>{fieldState.error?.message}</ErrorText>
          </>
        )}
      />

      <View style={common.rowCenterBetween}>
        <Text style={styles.switchLabel}>Dividir entre todos</Text>
        <Controller
          control={control}
          name="splitAll"
          render={({ field }) => <Switch value={field.value} onValueChange={field.onChange} />}
        />
      </View>
      {!splitAll && (
        <Controller
          control={control}
          name="participantUserIds"
          render={({ field, fieldState }) => (
            <>
              {group.members.map((m) => (
                <CheckRow
                  key={m.userId}
                  label={m.displayName}
                  checked={field.value.includes(m.userId)}
                  onToggle={() =>
                    field.onChange(
                      field.value.includes(m.userId)
                        ? field.value.filter((u) => u !== m.userId)
                        : [...field.value, m.userId],
                    )
                  }
                />
              ))}
              <ErrorText>{fieldState.error?.message}</ErrorText>
            </>
          )}
        />
      )}

      <Muted>Fecha</Muted>
      <Controller
        control={control}
        name="expenseDate"
        render={({ field }) => <DateField value={field.value} onChange={field.onChange} />}
      />

      <AttachmentPicker file={file} onChange={setFile} />

      <ErrorText>{queryError(create)}</ErrorText>
      <Button title="Guardar gasto" onPress={() => void submit()} loading={create.isPending} />
    </Screen>
  );
}
