export enum BanType {
  TEMPORARY = "temporary",
  PERMANENT = "permanent",
}

export enum BanAction {
  BANNED = "banned",
  UNBANNED = "unbanned",
}

export class BanRecord {
  action!: BanAction;
  banType!: BanType | null;
  reason!: string | null;
  bannedUntil!: Date | null;
}

export class Moderation {
  id!: string;
  userId!: string;
  moderatorId!: string;
  createdAt!: Date;
  ban!: BanRecord;
}
