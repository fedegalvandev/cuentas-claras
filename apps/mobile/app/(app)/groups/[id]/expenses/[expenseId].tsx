import { useLocalSearchParams } from 'expo-router';
import { Image, Text } from 'react-native';
import { API_URL, authHeaders } from '../../../../../src/api/client';
import { expensesApi } from '../../../../../src/api/endpoints';
import { Card, ErrorText, Loading, Muted, Screen, Title } from '../../../../../src/components/ui';
import { useCurrencies, useLoad } from '../../../../../src/lib/hooks';
import { formatDate, formatMoney } from '../../../../../src/lib/money';

export default function ExpenseDetailScreen() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  const currencies = useCurrencies();
  const { data: e, loading, error } = useLoad(() => expensesApi.get(id, expenseId));

  if (loading) return <Loading />;
  if (!e)
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );

  return (
    <Screen>
      <Title>{e.description}</Title>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>{formatMoney(e.amountMinor, e.currency, currencies)}</Text>
      <Muted>
        Pagó {e.paidBy.displayName} · {formatDate(e.expenseDate)}
      </Muted>

      <Title>Le toca a cada uno</Title>
      <Card>
        {e.participants.map((p) => (
          <Text key={p.userId} style={{ fontSize: 16 }}>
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
          style={{ width: '100%', height: 320, borderRadius: 10 }}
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
