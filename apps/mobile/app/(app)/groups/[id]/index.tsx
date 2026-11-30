import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { expensesApi, groupsApi } from '../../../../src/api/endpoints';
import { useAuth } from '../../../../src/auth/AuthContext';
import { Button, Card, colors, ErrorText, Loading, Muted, Screen, Title } from '../../../../src/components/ui';
import { useCurrencies, useLoad } from '../../../../src/lib/hooks';
import { balanceMessage, formatDate, formatMoney } from '../../../../src/lib/money';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const currencies = useCurrencies();
  const group = useLoad(() => groupsApi.get(id));
  const balances = useLoad(() => groupsApi.balances(id));
  const expenses = useLoad(() => expensesApi.list(id));

  const error = group.error ?? balances.error ?? expenses.error;
  if (group.loading) return <Loading />;

  return (
    <Screen>
      <Stack.Screen options={{ title: group.data?.name ?? 'Grupo' }} />
      <ErrorText>{error}</ErrorText>
      {group.data?.description ? <Muted>{group.data.description}</Muted> : null}

      {/* Resumen de cuenta del usuario logueado: un bloque por moneda (sin conversión). */}
      <Title>Tu estado</Title>
      {balances.data?.currencies.length === 0 && (
        <Card>
          <Muted>Todavía no hay gastos.</Muted>
        </Card>
      )}
      {balances.data?.currencies.map((b) => (
        <Card key={b.currency}>
          <Text style={{ fontWeight: '700', color: colors.primary }}>{b.currency}</Text>
          <Text style={{ fontSize: 16 }}>{balanceMessage(b, user!.id, currencies)}</Text>
        </Card>
      ))}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button
            title="+ Agregar gasto"
            onPress={() => router.push({ pathname: '/groups/[id]/expenses/new', params: { id } })}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Miembros"
            variant="secondary"
            onPress={() => router.push({ pathname: '/groups/[id]/members', params: { id } })}
          />
        </View>
      </View>

      <Title>Gastos</Title>
      {expenses.loading ? (
        <Loading />
      ) : expenses.data?.items.length === 0 ? (
        <Muted>No hay gastos cargados.</Muted>
      ) : null}
      {expenses.data?.items.map((e) => (
        <Link
          key={e.id}
          href={{ pathname: '/groups/[id]/expenses/[expenseId]', params: { id, expenseId: e.id } }}
          asChild
        >
          <Pressable accessibilityRole="button">
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', flex: 1 }}>
                  {e.description}
                  {e.attachment ? ' 📎' : ''}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '600' }}>
                  {formatMoney(e.amountMinor, e.currency, currencies)}
                </Text>
              </View>
              <Muted>
                Pagó {e.paidBy.displayName} · {formatDate(e.expenseDate)}
              </Muted>
            </Card>
          </Pressable>
        </Link>
      ))}
    </Screen>
  );
}
