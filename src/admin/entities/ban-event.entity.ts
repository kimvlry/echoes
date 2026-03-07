import { BanAction, BanType } from "../../domain/enums";

export class BanEventEntity {
  id!: string;
  userId!: string;
  adminId!: string;
  action!: BanAction;
  banType!: BanType | null;
  reason!: string | null;
  bannedUntil!: Date | null;
  createdAt!: Date;
}
