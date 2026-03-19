import { Inject, Injectable, Logger, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ModerationService } from "../moderation/moderation.service";
import { FirebaseAuthService } from "./firebase/firebase-auth.service";
import {
  FIREBASE_AUTH_CONFIG,
  type FirebaseAuthConfig,
} from "./firebase/firebase-auth.config";

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SessionMiddleware.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly moderationService: ModerationService,
    private readonly firebaseAuthService: FirebaseAuthService,
    @Inject(FIREBASE_AUTH_CONFIG) private readonly fbConfig: FirebaseAuthConfig,
  ) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    try {
      const tokenRaw: unknown = req.cookies?.[this.fbConfig.sessionCookieName];
      if (typeof tokenRaw !== "string" || !tokenRaw) {
        return next();
      }
      const token = tokenRaw;

      let decoded: { uid: string } | null = null;
      try {
        decoded = await this.firebaseAuthService.verifySessionCookie(token);
      } catch {
        decoded = null;
      }
      if (!decoded?.uid) {
        return next();
      }

      const user = await this.firebaseAuthService.getOrCreateLocalUser({
        uid: decoded.uid,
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
