import { Link, router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { Button, Card, ErrorText, Loading, Muted, Screen, Title } from '../../src/components/ui';
import { queryError, useGroups } from '../../src/lib/queries';
import { groupsList } from '../../src/styles/screens.styles';

export default function GroupsScreen() {
  const { user, signOut } = useAuth();
  const groupsQuery = useGroups();
  const { data: groups, refetch } = groupsQuery;

  return (
    <Screen>
      <Muted>Hola, {user?.displayName}</Muted>
      <Title>Tus grupos</Title>
      <ErrorText>{queryError(groupsQuery)}</ErrorText>
      {groupsQuery.isPending ? (
        <Loading />
      ) : groups?.length === 0 ? (
        <Muted>Todavía no tenés grupos. Creá uno o unite con un link.</Muted>
      ) : null}
      {groups?.map((g) => (
        <Link key={g.id} href={{ pathname: '/groups/[id]', params: { id: g.id } }} asChild>
          <Pressable accessibilityRole="button">
            <Card>
              <Text style={groupsList.groupName}>{g.name}</Text>
              {g.description ? <Muted>{g.description}</Muted> : null}
              <Muted>Moneda por defecto: {g.defaultCurrency}</Muted>
            </Card>
          </Pressable>
        </Link>
      ))}
      <Button title="+ Nuevo grupo" onPress={() => router.push('/groups/new')} />
      <Button title="Unirse con link" variant="secondary" onPress={() => router.push('/join')} />
      <Button title="Actualizar" variant="secondary" onPress={() => void refetch()} />
      <Button title="Cerrar sesión" variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
