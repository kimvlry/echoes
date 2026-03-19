import { DynamicModule, Global, Module } from "@nestjs/common";
import { AUTH_COOKIE_NAME, AUTH_SESSION_TTL_MS } from "../auth.constants";
import {
  FIREBASE_AUTH_CONFIG,
  type FirebaseAuthConfig,
} from "./firebase-auth.config";
import { FirebaseAuthService } from "./firebase-auth.service";

@Global()
@Module({})
export class FirebaseAuthModule {
  static forRoot(
    config: Partial<Omit<FirebaseAuthConfig, "apiKey" | "projectId" | "clientEmail" | "privateKey">> &
      Pick<FirebaseAuthConfig, "apiKey" | "projectId" | "clientEmail" | "privateKey">,
  ): DynamicModule {
    const normalized: FirebaseAuthConfig = {
      apiKey: config.apiKey,
      projectId: config.projectId,
      clientEmail: config.clientEmail,
      privateKey: config.privateKey,
      sessionCookieName: config.sessionCookieName ?? AUTH_COOKIE_NAME,
      sessionTtlMs: config.sessionTtlMs ?? AUTH_SESSION_TTL_MS,
    };

    return {
      module: FirebaseAuthModule,
      providers: [
        { provide: FIREBASE_AUTH_CONFIG, useValue: normalized },
        FirebaseAuthService,
      ],
      exports: [FIREBASE_AUTH_CONFIG, FirebaseAuthService],
    };
  }
}

