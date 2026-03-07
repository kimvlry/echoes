export class Streak {
  id!: string;
  userId!: string;
  currentDays!: number;
  bestDays!: number;
  lastActiveAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
