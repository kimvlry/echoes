export enum UserRole {
  USER = "user",
  ADMIN = "admin",
}

export class User {
  id!: string;
  email!: string;
  username!: string | null;
  password!: string;
  role!: UserRole;
  createdAt!: Date;
  totalPosts!: number;
  streak!: {
    currentDays: number;
    bestDays: number;
    lastActiveAt: Date | null;
  } | null;
}
