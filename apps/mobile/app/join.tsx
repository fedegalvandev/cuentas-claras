import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm } from 'react-hook-form';
import { FormField } from '../src/components/FormField';
import { Button, ErrorText, Muted, Screen } from '../src/components/ui';
import { queryError, useJoinGroup } from '../src/lib/queries';
import { JoinValues, joinSchema } from '../src/lib/schemas';
import { extractToken } from '../src/lib/money';

export default function JoinScreen() {
  // Si la app se abrió desde el deep link, el token llega como parámetro; si no, se pega a mano.
  const params = useLocalSearchParams<{ token?: string }>();
  const join = useJoinGroup();
  const { control, handleSubmit } = useForm<JoinValues>({
    resolver: zodResolver(joinSchema),
    defaultValues: { link: params.token ?? '' },
  });

  const submit = handleSubmit((v) =>
    join.mutate(extractToken(v.link), {
      onSuccess: (group) => router.replace({ pathname: '/groups/[id]', params: { id: group.id } }),
    }),
  );

  return (
    <Screen>
      <Muted>Pegá el link de invitación (o el código) que te compartieron.</Muted>
      <FormField control={control} name="link" label="Link o código" multiline />
      <ErrorText>{queryError(join)}</ErrorText>
      <Button title="Unirme al grupo" onPress={() => void submit()} loading={join.isPending} />
    </Screen>
  );
}
