import { api } from './client';
import type {
  Attachment,
  AuthResponse,
  CreatedInviteLink,
  Currency,
  CurrencyBalance,
  Expense,
  Group,
  GroupDetail,
  InviteLink,
  NewExpenseInput,
  User,
} from './types';

export const authApi = {
  login: (email: string, password: string) =>
    api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (email: string, password: string, displayName: string) =>
    api<AuthResponse>('/auth/register', { method: 'POST', body: { email, password, displayName } }),
  me: () => api<User>('/auth/me'),
  logout: () => api<void>('/auth/logout', { method: 'POST' }),
};

export const currenciesApi = { list: () => api<Currency[]>('/currencies') };

export const groupsApi = {
  list: () => api<Group[]>('/groups'),
  get: (id: string) => api<GroupDetail>(`/groups/${id}`),
  create: (input: { name: string; description?: string; defaultCurrency: string }) =>
    api<Group>('/groups', { method: 'POST', body: input }),
  invite: (id: string, email: string) =>
    api<{ status: 'added' | 'invited' }>(`/groups/${id}/invitations`, { method: 'POST', body: { email } }),
  createLink: (id: string, expiresInDays: number) =>
    api<CreatedInviteLink>(`/groups/${id}/invite-links`, { method: 'POST', body: { expiresInDays } }),
  listLinks: (id: string) => api<InviteLink[]>(`/groups/${id}/invite-links`),
  revokeLink: (id: string, linkId: string) => api<void>(`/groups/${id}/invite-links/${linkId}`, { method: 'DELETE' }),
  join: (token: string) => api<Group>('/groups/join', { method: 'POST', body: { token } }),
  balances: (id: string) => api<{ currencies: CurrencyBalance[] }>(`/groups/${id}/balances`),
};

export const expensesApi = {
  list: (groupId: string) => api<{ items: Expense[]; total: number }>(`/groups/${groupId}/expenses?limit=100`),
  get: (groupId: string, id: string) => api<Expense>(`/groups/${groupId}/expenses/${id}`),
  create: (groupId: string, input: NewExpenseInput) =>
    api<Expense>(`/groups/${groupId}/expenses`, { method: 'POST', body: input }),
  upload: (groupId: string, id: string, file: { uri: string; name: string; type: string }) => {
    const form = new FormData();
    // React Native acepta { uri, name, type } como "archivo" en FormData (el tipo de DOM no lo conoce).
    form.append('file', file as unknown as Blob);
    return api<Attachment>(`/groups/${groupId}/expenses/${id}/attachment`, { method: 'PUT', form });
  },
};
