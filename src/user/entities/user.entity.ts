import { UserRole } from "../../domain/enums";

export class UserEntity {
  id!: string;
  email!: string;
  password!: string;
  role!: UserRole;
  createdAt!: Date;
  banned!: boolean;
  bannedAt!: Date | null;
  bannedBy!: string | null;
  bannedUntil!: Date | null;
  banReason!: string | null;
}
