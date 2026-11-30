export interface ExpenseParticipantView {
  userId: string;
  displayName: string;
  shareMinor: bigint;
}

export interface AttachmentMeta {
  id: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amountMinor: bigint;
  currency: string;
  paidBy: { userId: string; displayName: string };
  createdById: string;
  /** Día calendario YYYY-MM-DD. */
  expenseDate: string;
  createdAt: Date;
  participants: ExpenseParticipantView[];
  attachment: AttachmentMeta | null;
}

export interface NewExpense {
  groupId: string;
  description: string;
  amountMinor: bigint;
  currency: string;
  paidById: string;
  createdById: string;
  expenseDate: string;
  shares: { userId: string; shareMinor: bigint }[];
}
