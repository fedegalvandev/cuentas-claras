import { useLocalSearchParams } from 'expo-router';
import { Image, Text } from 'react-native';
import { API_URL, authHeaders } from '../../../../../src/api/client';
import { Card, ErrorText, Loading, Muted, Screen, Title } from '../../../../../src/components/ui';
import { formatDate, formatMoney } from '../../../../../src/lib/money';
import { queryError, useCurrencies, useExpense } from '../../../../../src/lib/queries';
import { expenseDetail as styles } from '../../../../../src/styles/screens.styles';

export default function ExpenseDetailScreen() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  const currencies = useCurrencies();
  const query = useExpense(id, expenseId);
  const e = query.data;

  if (query.isPending) return <Loading />;
  if (!e)
    return (
      <Screen>
        <ErrorText>{queryError(query)}</ErrorText>
      </Screen>
    );

  return (
    <Screen>
      <Title>{e.description}</Title>
      <Text style={styles.amount}>{formatMoney(e.amountMinor, e.currency, currencies)}</Text>
      <Muted>
        Pagó {e.paidBy.displayName} · {formatDate(e.expenseDate)}
      </Muted>

      <Title>Le toca a cada uno</Title>
      <Card>
        {e.participants.map((p) => (
          <Text key={p.userId} style={styles.participant}>
            {p.displayName}: {formatMoney(p.shareMinor, e.currency, currencies)}
          </Text>
        ))}
      </Card>
      <Muted>Si el monto no divide exacto, el centavo que sobra se reparte en orden fijo (ver README).</Muted>

      <Title>Adjunto</Title>
      {!e.attachment ? (
        <Muted>Sin adjunto.</Muted>
      ) : e.attachment.mimeType.startsWith('image/') ? (
        // La API exige el JWT también para descargar el adjunto (solo miembros del grupo).
        <Image
          source={{ uri: `${API_URL}/groups/${id}/expenses/${expenseId}/attachment`, headers: authHeaders() }}
          style={styles.attachment}
          resizeMode="contain"
        />
      ) : (
        <Card>
          <Text>{e.attachment.originalFilename}</Text>
          <Muted>Los PDF no se previsualizan en la app.</Muted>
        </Card>
      )}
    </Screen>
  );
}
