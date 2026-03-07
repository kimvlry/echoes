export enum UserRole {
  USER = "user",
  ADMIN = "admin",
}

export class User {
  id!: string;
  email!: string;
  password!: string;
  role!: UserRole;
  createdAt!: Date;
  totalPosts!: number;
  banned!: boolean;
  bannedAt!: Date | null;
  bannedBy!: string | null;
  bannedUntil!: Date | null;
  banReason!: string | null;
  streak!: {
    currentDays: number;
    bestDays: number;
    lastActiveAt: Date | null;
  } | null;
}
