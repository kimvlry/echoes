import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AUTH_COOKIE_NAME } from "./auth.constants";
import { verifySignedSession } from "./signed-session";
import { ModerationService } from "../moderation/moderation.service";

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SessionMiddleware.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly moderationService: ModerationService,
  ) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    try {
      const tokenRaw: unknown = req.cookies?.[AUTH_COOKIE_NAME];
      if (typeof tokenRaw !== "string" || !tokenRaw) {
        return next();
      }
      const token = tokenRaw;

      const secret = process.env.SESSION_SECRET ?? "dev-session-secret";
      const payload = verifySignedSession(token, secret);
      if (!payload) {
        return next();
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
        },
      });
      if (!user) {
        return next();
      }
      if (await this.moderationService.isBanned(user.id)) {
        return next();
      }

      req.user = user;
      const streak = await this.prisma.streak.findUnique({
        where: { userId: user.id },
        select: { currentDays: true, bestDays: true, lastActiveAt: true },
      });
      req.streak = streak ?? undefined;
      return next();
    } catch (err) {
      // If DB connection drops, do not fail the entire request: treat as unauthenticated.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P1017"
      ) {
        this.logger.warn(
          "Prisma connection dropped while resolving session (P1017). Skipping auth for this request.",
        );
        // Best-effort reconnect for subsequent requests.
        try {
          await this.prisma.$disconnect();
          await this.prisma.$connect();
        } catch {
          // Ignore reconnect failures here.
        }
        return next();
      }

      this.logger.error("Failed to resolve session", err as Error);
      return next();
    }
  }
}
