import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FIREBASE_AUTH_CONFIG, type FirebaseAuthConfig } from "./firebase-auth.config";
import { PrismaService } from "../../prisma/prisma.service";
import { randomUUID } from "crypto";
import {
  adjectives,
  animals,
  uniqueNamesGenerator,
} from "unique-names-generator";
import { Prisma } from "@prisma/client";

type FirebaseLoginResult = {
  idToken: string;
  uid: string;
  email: string;
};

@Injectable()
export class FirebaseAuthService {
  constructor(
    @Inject(FIREBASE_AUTH_CONFIG) private readonly cfg: FirebaseAuthConfig,
    private readonly prisma: PrismaService,
  ) {
    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId: cfg.projectId,
          clientEmail: cfg.clientEmail,
          privateKey: cfg.privateKey.replace(/\\n/g, "\n"),
        }),
      });
    }
  }

  private async callIdentityToolkit<T>(
    endpoint: "signUp" | "signInWithPassword",
    body: Record<string, unknown>,
  ): Promise<T> {
    const path =
      endpoint === "signUp" ? "accounts:signUp" : "accounts:signInWithPassword";
    const url = `https://identitytoolkit.googleapis.com/v1/${path}?key=${encodeURIComponent(
      this.cfg.apiKey,
    )}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const json = (await res.json()) as any;
    if (!res.ok) {
      const msg = json?.error?.message ? String(json.error.message) : "AUTH_FAILED";
      if (msg === "EMAIL_EXISTS") {
        throw new ConflictException("Email already registered");
      }
      if (msg === "INVALID_PASSWORD" || msg === "EMAIL_NOT_FOUND") {
        throw new UnauthorizedException("Invalid credentials");
      }
      if (msg.startsWith("WEAK_PASSWORD")) {
        throw new BadRequestException(msg);
      }
      throw new UnauthorizedException(msg);
    }
    return json as T;
  }

  async signUp(email: string, password: string): Promise<FirebaseLoginResult> {
    const out = await this.callIdentityToolkit<{
      idToken: string;
      localId: string;
      email: string;
    }>("signUp", {
      email,
      password,
      returnSecureToken: true,
    });
    return { idToken: out.idToken, uid: out.localId, email: out.email };
  }

  async signIn(email: string, password: string): Promise<FirebaseLoginResult> {
    const out = await this.callIdentityToolkit<{
      idToken: string;
      localId: string;
      email: string;
    }>("signInWithPassword", {
      email,
      password,
      returnSecureToken: true,
    });
    return { idToken: out.idToken, uid: out.localId, email: out.email };
  }

  async createSessionCookie(idToken: string): Promise<string> {
    const auth = getAuth();
    return auth.createSessionCookie(idToken, { expiresIn: this.cfg.sessionTtlMs });
  }

  async verifySessionCookie(cookie: string) {
    const auth = getAuth();
    return auth.verifySessionCookie(cookie, true);
  }

  private generateUsername() {
    const base = uniqueNamesGenerator({
      dictionaries: [adjectives, animals],
      separator: "_",
      style: "lowerCase",
    });
    const suffix = Math.floor(Math.random() * 1000);
    return `${base}_${suffix}`.slice(0, 32);
  }

  async getOrCreateLocalUser(params: { uid: string; email?: string }) {
    const byUid = await this.prisma.user.findUnique({
      where: { authUserId: params.uid },
      select: { id: true, email: true, username: true, role: true, authUserId: true },
    });
    if (byUid) return byUid;

    const email =
      params.email ??
      (await getAuth().getUser(params.uid)).email ??
      undefined;
    if (!email) {
      throw new UnauthorizedException("FIREBASE_USER_EMAIL_MISSING");
    }

    const byEmail = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        authUserId: true,
      },
    });
    if (byEmail) {
      if (!byEmail.authUserId) {
        await this.prisma.user.update({
          where: { id: byEmail.id },
          data: { authUserId: params.uid },
          select: { id: true },
        });
      }
      return {
        id: byEmail.id,
        email: byEmail.email,
        username: byEmail.username,
        role: byEmail.role,
        authUserId: byEmail.authUserId ?? params.uid,
      };
    }

    const created = await this.prisma.user.create({
      data: {
        id: randomUUID(),
        email,
        username: this.generateUsername(),
        authUserId: params.uid,
      },
      select: { id: true, email: true, username: true, role: true, authUserId: true },
    }).catch((err: unknown) => {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2011" &&
        Array.isArray((err.meta as any)?.constraint) &&
        String(((err.meta as any).constraint as unknown[]).join(","))
          .toLowerCase()
          .includes("password")
      ) {
        // DB schema is out of sync with Prisma schema (migration not applied).
        throw new ServiceUnavailableException(
          "Database migration required: drop users.password column (run prisma migrate deploy/dev).",
        );
      }
      throw err;
    });
    return created;
  }

  async deleteFirebaseUser(uid: string) {
    const auth = getAuth();
    try {
      await auth.deleteUser(uid);
    } catch (err: any) {
      // If already deleted in Firebase, treat as success.
      if (typeof err?.code === "string" && err.code === "auth/user-not-found") {
        return;
      }
      throw err;
    }
  }
}
