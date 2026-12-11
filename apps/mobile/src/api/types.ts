// Tipos de la API derivados de schema.ts, que se GENERA desde el OpenAPI de la API (npm run api:types en la raíz).
// No se editan a mano: si cambia un DTO en apps/api, se regenera y TypeScript marca lo que dejó de coincidir.
// Los montos son enteros en unidad mínima (ver docs/ARCHITECTURE.md).
import type { components } from './schema';

type Schemas = components['schemas'];

export type User = Schemas['UserResponseDto'];
export type AuthResponse = Schemas['AuthResponseDto'];
export type Currency = Schemas['CurrencyResponseDto'];
export type Group = Schemas['GroupResponseDto'];
export type GroupDetail = Schemas['GroupDetailResponseDto'];
export type Member = GroupDetail['members'][number];
export type InviteLink = Schemas['InviteLinkResponseDto'];
export type CreatedInviteLink = Schemas['CreatedInviteLinkResponseDto'];
export type InviteResult = Schemas['InviteResultResponseDto'];
export type Attachment = Schemas['AttachmentResponseDto'];
export type Expense = Schemas['ExpenseResponseDto'];
export type ExpenseList = Schemas['ExpenseListResponseDto'];
export type Participant = Expense['participants'][number];
export type Settlement = Schemas['SettlementDto'];
export type CurrencyBalance = Schemas['CurrencyBalanceDto'];
export type Balances = Schemas['BalancesResponseDto'];
export type NewGroupInput = Schemas['CreateGroupDto'];
export type NewExpenseInput = Schemas['CreateExpenseDto'];
