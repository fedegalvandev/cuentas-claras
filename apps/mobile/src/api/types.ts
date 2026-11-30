// Tipos de las respuestas de la API (ver docs/ARCHITECTURE.md). Los montos son enteros en unidad mínima.
export interface User {
  id: string;
  email: string;
  displayName: string;
}
export interface AuthResponse {
  accessToken: string;
  user: User;
}
export interface Currency {
  code: string;
  name: string;
  symbol: string;
  minorUnits: number;
}
export interface Group {
  id: string;
  name: string;
  description: string | null;
  defaultCurrency: string;
  createdAt: string;
}
export interface Member {
  userId: string;
  displayName: string;
}
export interface GroupDetail extends Group {
  members: Member[];
}
export interface InviteLink {
  id: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}
export interface CreatedInviteLink extends InviteLink {
  token: string;
  url: string;
}
export interface Attachment {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
}
export interface Participant {
  userId: string;
  displayName: string;
  shareMinor: number;
}
export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amountMinor: number;
  currency: string;
  paidBy: Member;
  expenseDate: string;
  createdAt: string;
  participants: Participant[];
  attachment: Attachment | null;
}
export interface Settlement {
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  amountMinor: number;
}
export interface CurrencyBalance {
  currency: string;
  members: { userId: string; displayName: string; netMinor: number }[];
  settlements: Settlement[];
}
export interface NewExpenseInput {
  description: string;
  amount: string;
  currency: string;
  paidByUserId: string;
  splitMode: 'ALL' | 'SELECTED';
  participantUserIds?: string[];
  expenseDate: string;
}
