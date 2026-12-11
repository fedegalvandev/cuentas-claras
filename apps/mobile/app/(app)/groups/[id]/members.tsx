import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Share, Text, View } from 'react-native';
import type { InviteLink } from '../../../../src/api/types';
import { FormField } from '../../../../src/components/FormField';
import { Button, Card, Chip, ErrorText, Loading, Muted, Screen, Title } from '../../../../src/components/ui';
import {
  queryError,
  useCreateInviteLink,
  useGroup,
  useInviteLinks,
  useInviteMember,
  useRevokeInviteLink,
} from '../../../../src/lib/queries';
import { InviteValues, inviteSchema } from '../../../../src/lib/schemas';
import { common } from '../../../../src/styles/common.styles';
import { members as styles } from '../../../../src/styles/screens.styles';

const linkStatus = (l: InviteLink): string =>
  l.revokedAt
    ? 'Revocado'
    : new Date(l.expiresAt) < new Date()
      ? 'Vencido'
      : `Activo hasta ${new Date(l.expiresAt).toLocaleDateString('es-AR')}`;

export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const links = useInviteLinks(id);
  const invite = useInviteMember(id);
  const createLink = useCreateInviteLink(id);
  const revoke = useRevokeInviteLink(id);

  const [days, setDays] = useState(7);
  const created = createLink.data; // el link recién creado: solo acá viaja el token (la API no lo vuelve a dar)
  const { control, handleSubmit, reset } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '' },
  });

  const submitInvite = handleSubmit((v) => invite.mutate(v.email, { onSuccess: () => reset() }));
  const inviteMsg = invite.data
    ? invite.data.status === 'added'
      ? 'Listo: esa persona ya tenía cuenta y fue agregada al grupo.'
      : 'Invitación pendiente: se activa cuando se registre con ese email.'
    : null;

  const doRevoke = (linkId: string) =>
    revoke.mutate(linkId, {
      onSuccess: () => {
        if (created?.id === linkId) createLink.reset(); // ya no tiene sentido mostrar el link recién creado
      },
    });

  return (
    <Screen>
      <ErrorText>{queryError(invite, createLink, revoke, group, links)}</ErrorText>

      <Title>Miembros</Title>
      {group.isPending ? (
        <Loading />
      ) : (
        group.data?.members.map((m) => (
          <Text key={m.userId} style={styles.member}>
            • {m.displayName}
          </Text>
        ))
      )}

      <Title>Invitar por email</Title>
      <FormField control={control} name="email" label="Email" keyboardType="email-address" />
      <Button title="Invitar" onPress={() => void submitInvite()} loading={invite.isPending} />
      {inviteMsg ? <Muted>{inviteMsg}</Muted> : null}

      <Title>Link de invitación</Title>
      <Muted>Vence en:</Muted>
      <View style={common.row}>
        {[1, 7, 30].map((d) => (
          <Chip key={d} label={`${d} día${d > 1 ? 's' : ''}`} selected={days === d} onPress={() => setDays(d)} />
        ))}
      </View>
      <Button
        title="Crear link"
        variant="secondary"
        onPress={() => createLink.mutate(days)}
        loading={createLink.isPending}
      />

      {created ? (
        <Card>
          <Text selectable style={styles.linkUrl}>
            {created.url}
          </Text>
          <Muted>Copiá o compartí el link ahora: por seguridad no se vuelve a mostrar.</Muted>
          <Button
            title="Compartir link"
            onPress={() => void Share.share({ message: `Unite a mi grupo en Cuentas Claras: ${created.url}` })}
          />
        </Card>
      ) : null}

      {links.data?.map((l) => (
        <Card key={l.id}>
          <Text>{linkStatus(l)}</Text>
          {!l.revokedAt && new Date(l.expiresAt) > new Date() ? (
            <Button
              title="Revocar"
              variant="danger"
              onPress={() =>
                Alert.alert('Revocar link', 'Quien lo tenga ya no podrá unirse.', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Revocar', style: 'destructive', onPress: () => doRevoke(l.id) },
                ])
              }
            />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
