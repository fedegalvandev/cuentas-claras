import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../../../../src/auth/AuthContext';
import { Button, Card, ErrorText, Loading, Muted, Screen, Title } from '../../../../src/components/ui';
import { balanceMessage, formatDate, formatMoney } from '../../../../src/lib/money';
import { queryError, useBalances, useCurrencies, useExpenses, useGroup } from '../../../../src/lib/queries';
import { common } from '../../../../src/styles/common.styles';
import { group as styles } from '../../../../src/styles/screens.styles';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const currencies = useCurrencies();
  const group = useGroup(id);
  const balances = useBalances(id);
  const expenses = useExpenses(id);

  if (group.isPending) return <Loading />;

  return (
    <Screen>
      <Stack.Screen options={{ title: group.data?.name ?? 'Grupo' }} />
      <ErrorText>{queryError(group, balances, expenses)}</ErrorText>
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
          <Text style={styles.currencyCode}>{b.currency}</Text>
          <Text style={styles.balanceText}>{balanceMessage(b, user!.id, currencies)}</Text>
        </Card>
      ))}

      <View style={common.row}>
        <View style={common.flex1}>
          <Button
            title="+ Agregar gasto"
            onPress={() => router.push({ pathname: '/groups/[id]/expenses/new', params: { id } })}
          />
        </View>
        <View style={common.flex1}>
          <Button
            title="Miembros"
            variant="secondary"
            onPress={() => router.push({ pathname: '/groups/[id]/members', params: { id } })}
          />
        </View>
      </View>

      <Title>Gastos</Title>
      {expenses.isPending ? (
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
              <View style={common.rowBetween}>
                <Text style={styles.expenseTitle}>
                  {e.description}
                  {e.attachment ? ' 📎' : ''}
                </Text>
                <Text style={styles.expenseAmount}>{formatMoney(e.amountMinor, e.currency, currencies)}</Text>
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
