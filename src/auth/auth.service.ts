import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private utcDayStamp(date: Date) {
    return Math.floor(date.getTime() / 86_400_000);
  }

  async touchStreak(userId: string) {
    const now = new Date();
    const todayStamp = this.utcDayStamp(now);

    const existing = await this.prisma.streak.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        currentDays: true,
        bestDays: true,
        lastActiveAt: true,
      },
    });

    if (!existing) {
      return this.prisma.streak.create({
        data: {
          userId,
          currentDays: 1,
          bestDays: 1,
          lastActiveAt: now,
        },
      });
    }

    const lastStamp = existing.lastActiveAt
      ? this.utcDayStamp(existing.lastActiveAt)
      : null;

    let currentDays = existing.currentDays;
    if (lastStamp === todayStamp) {
      // Already touched today (do not increment/reset).
      return existing;
    } else if (lastStamp === todayStamp - 1) {
      currentDays += 1;
    } else {
      currentDays = 1;
    }

    const bestDays = Math.max(existing.bestDays, currentDays);

    return this.prisma.streak.update({
      where: { id: existing.id },
      data: {
        currentDays,
        bestDays,
        lastActiveAt: now,
      },
    });
  }
}
