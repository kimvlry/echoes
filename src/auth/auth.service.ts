import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ModerationService } from "../moderation/moderation.service";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import {
  adjectives,
  animals,
  uniqueNamesGenerator,
} from "unique-names-generator";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly moderationService: ModerationService,
  ) {}

  private generateUsername() {
    const base = uniqueNamesGenerator({
      dictionaries: [adjectives, animals],
      separator: "_",
      style: "lowerCase",
    });
    const suffix = Math.floor(Math.random() * 1000);
    return `${base}_${suffix}`.slice(0, 32);
  }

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

  async register(email: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    let lastError: unknown;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const user = await this.prisma.user.create({
          data: {
            id: randomUUID(),
            email,
            username: this.generateUsername(),
            passwordHash,
          },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
          },
        });

        return { user };
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError;
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    if (await this.moderationService.isBanned(user.id)) {
      throw new ForbiddenException("User is banned");
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException("Invalid credentials");
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    };
  }
}
