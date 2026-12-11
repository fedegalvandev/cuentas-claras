import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { CurrencyPicker } from '../../../src/components/CurrencyPicker';
import { FormField } from '../../../src/components/FormField';
import { Button, ErrorText, Muted, Screen } from '../../../src/components/ui';
import { queryError, useCreateGroup, useCurrencies } from '../../../src/lib/queries';
import { GroupValues, groupSchema } from '../../../src/lib/schemas';

export default function NewGroupScreen() {
  const currencies = useCurrencies();
  const create = useCreateGroup();
  const { control, handleSubmit } = useForm<GroupValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: { name: '', description: '', defaultCurrency: 'ARS' },
  });

  const submit = handleSubmit((v) =>
    create.mutate(
      { name: v.name, description: v.description || undefined, defaultCurrency: v.defaultCurrency },
      { onSuccess: (group) => router.replace({ pathname: '/groups/[id]', params: { id: group.id } }) },
    ),
  );

  return (
    <Screen>
      <FormField
        control={control}
        name="name"
        label="Nombre"
        autoCapitalize="sentences"
        placeholder="Viaje a Bariloche"
        maxLength={120}
      />
      <FormField
        control={control}
        name="description"
        label="Descripción (opcional)"
        autoCapitalize="sentences"
        multiline
        maxLength={500}
      />
      <Muted>Moneda por defecto</Muted>
      <Controller
        control={control}
        name="defaultCurrency"
        render={({ field }) => <CurrencyPicker value={field.value} currencies={currencies} onChange={field.onChange} />}
      />
      <ErrorText>{queryError(create)}</ErrorText>
      <Button title="Crear grupo" onPress={() => void submit()} loading={create.isPending} />
    </Screen>
  );
}
