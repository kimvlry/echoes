import { UserRole } from "../../domain/enums";

export class RoleChangeEntity {
  id!: string;
  userId!: string;
  changedBy!: string;
  oldRole!: UserRole;
  newRole!: UserRole;
  createdAt!: Date;
}
