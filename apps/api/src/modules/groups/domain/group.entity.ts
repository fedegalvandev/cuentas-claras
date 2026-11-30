export interface Group {
  id: string;
  name: string;
  description: string | null;
  defaultCurrency: string;
  createdById: string;
  createdAt: Date;
}

export interface GroupMember {
  userId: string;
  displayName: string;
}

export interface GroupWithMembers extends Group {
  members: GroupMember[];
}

export interface InviteLink {
  id: string;
  groupId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}
