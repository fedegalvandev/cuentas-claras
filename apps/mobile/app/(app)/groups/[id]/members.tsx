import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, Text, View } from 'react-native';
import { messageOf } from '../../../../src/api/client';
import { groupsApi } from '../../../../src/api/endpoints';
import type { CreatedInviteLink, InviteLink } from '../../../../src/api/types';
import { Button, Card, Chip, ErrorText, Field, Loading, Muted, Screen, Title } from '../../../../src/components/ui';
import { useLoad } from '../../../../src/lib/hooks';

const linkStatus = (l: InviteLink): string =>
  l.revokedAt
    ? 'Revocado'
    : new Date(l.expiresAt) < new Date()
      ? 'Vencido'
      : `Activo hasta ${new Date(l.expiresAt).toLocaleDateString('es-AR')}`;

export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useLoad(() => groupsApi.get(id));
  const links = useLoad(() => groupsApi.listLinks(id));

  const [email, setEmail] = useState('');
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [days, setDays] = useState(7);
  const [created, setCreated] = useState<CreatedInviteLink | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(messageOf(e));
    }
  };

  const invite = () =>
    run(async () => {
      const { status } = await groupsApi.invite(id, email.trim());
      setInviteMsg(
        status === 'added'
          ? 'Listo: esa persona ya tenía cuenta y fue agregada al grupo.'
          : 'Invitación pendiente: se activa cuando se registre con ese email.',
      );
      setEmail('');
      await group.reload();
    });

  const createLink = () =>
    run(async () => {
      setCreated(await groupsApi.createLink(id, days));
      await links.reload();
    });

  const revoke = (linkId: string) =>
    run(async () => {
      await groupsApi.revokeLink(id, linkId);
      if (created?.id === linkId) setCreated(null);
      await links.reload();
    });

  return (
    <Screen>
      <ErrorText>{error ?? group.error ?? links.error}</ErrorText>

      <Title>Miembros</Title>
      {group.loading ? (
        <Loading />
      ) : (
        group.data?.members.map((m) => (
          <Text key={m.userId} style={{ fontSize: 16 }}>
            • {m.displayName}
          </Text>
        ))
      )}

      <Title>Invitar por email</Title>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Button title="Invitar" onPress={() => void invite()} disabled={!email.includes('@')} />
      {inviteMsg ? <Muted>{inviteMsg}</Muted> : null}

      <Title>Link de invitación</Title>
      <Muted>Vence en:</Muted>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 7, 30].map((d) => (
          <Chip key={d} label={`${d} día${d > 1 ? 's' : ''}`} selected={days === d} onPress={() => setDays(d)} />
        ))}
      </View>
      <Button title="Crear link" variant="secondary" onPress={() => void createLink()} />

      {created ? (
        <Card>
          <Text selectable style={{ fontSize: 13 }}>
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
                  { text: 'Revocar', style: 'destructive', onPress: () => void revoke(l.id) },
                ])
              }
            />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
