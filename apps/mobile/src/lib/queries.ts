// Capa de datos de la app: una consulta (useQuery) o mutación (useMutation) por endpoint, con sus claves de caché.
// Las pantallas no llaman a la API directo: usan estos hooks, y las mutaciones invalidan lo que cambió.
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { messageOf } from '../api/client';
import { currenciesApi, expensesApi, groupsApi } from '../api/endpoints';
import type { Currency, NewExpenseInput, NewGroupInput } from '../api/types';
import type { PickedFile } from '../components/AttachmentPicker';

export const keys = {
  currencies: ['currencies'] as const,
  groups: ['groups'] as const,
  // Todo lo de un grupo cuelga de ['groups', id]: invalidar ese prefijo refresca detalle, balances, gastos y links.
  group: (id: string) => ['groups', id] as const,
  balances: (id: string) => ['groups', id, 'balances'] as const,
  expenses: (id: string) => ['groups', id, 'expenses'] as const,
  expense: (groupId: string, id: string) => ['groups', groupId, 'expenses', id] as const,
  links: (id: string) => ['groups', id, 'links'] as const,
};

/** Vuelve a pedir los datos al volver a una pantalla (las pantallas del stack siguen montadas debajo). */
function useRefetchOnFocus(refetch: () => unknown) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false; // la primera carga ya la hace la consulta al montar
        return;
      }
      void refetch();
    }, [refetch]),
  );
}

function useScreenQuery<T>(options: UseQueryOptions<T>) {
  const query = useQuery(options);
  useRefetchOnFocus(query.refetch);
  return query;
}

/** Primer error de una lista de consultas, como texto para mostrar. */
export const queryError = (...queries: { error: Error | null }[]): string | null => {
  const failed = queries.find((q) => q.error);
  return failed?.error ? messageOf(failed.error) : null;
};

// ---------- consultas ----------

const NO_CURRENCIES: Currency[] = [];

/** La lista de monedas casi no cambia: una vez por sesión de la app. */
export function useCurrencies(): Currency[] {
  const { data } = useQuery({ queryKey: keys.currencies, queryFn: currenciesApi.list, staleTime: Infinity });
  return data ?? NO_CURRENCIES;
}

export const useGroups = () => useScreenQuery({ queryKey: keys.groups, queryFn: groupsApi.list });
export const useGroup = (id: string) => useScreenQuery({ queryKey: keys.group(id), queryFn: () => groupsApi.get(id) });
export const useBalances = (id: string) =>
  useScreenQuery({ queryKey: keys.balances(id), queryFn: () => groupsApi.balances(id) });
export const useExpenses = (groupId: string) =>
  useScreenQuery({ queryKey: keys.expenses(groupId), queryFn: () => expensesApi.list(groupId) });
export const useExpense = (groupId: string, id: string) =>
  useScreenQuery({ queryKey: keys.expense(groupId, id), queryFn: () => expensesApi.get(groupId, id) });
export const useInviteLinks = (id: string) =>
  useScreenQuery({ queryKey: keys.links(id), queryFn: () => groupsApi.listLinks(id) });

// ---------- mutaciones ----------

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewGroupInput) => groupsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.groups, exact: true }),
  });
}

export function useJoinGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => groupsApi.join(token),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.groups, exact: true }),
  });
}

export function useInviteMember(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => groupsApi.invite(groupId, email),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.group(groupId), exact: true }), // si ya tenía cuenta, suma un miembro
  });
}

export function useCreateInviteLink(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expiresInDays: number) => groupsApi.createLink(groupId, expiresInDays),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.links(groupId) }),
  });
}

export function useRevokeInviteLink(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => groupsApi.revokeLink(groupId, linkId),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.links(groupId) }),
  });
}

/** Crea el gasto y, si hay archivo, lo sube aparte: si la subida falla el gasto ya quedó guardado (uploadError). */
export function useCreateExpense(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ input, file }: { input: NewExpenseInput; file: PickedFile | null }) => {
      const expense = await expensesApi.create(groupId, input);
      const uploadError = file
        ? await expensesApi.upload(groupId, expense.id, file).then(
            () => null,
            (e: unknown) => messageOf(e),
          )
        : null;
      return { expense, uploadError };
    },
    // Un gasto nuevo cambia la lista y los balances (y el prefijo del grupo los cubre a ambos).
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.group(groupId) }),
  });
}
