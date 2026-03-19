export type FirebaseAuthConfig = {
  apiKey: string;
  projectId: string;
  clientEmail: string;
  privateKey: string;
  sessionCookieName: string;
  sessionTtlMs: number;
};

export const FIREBASE_AUTH_CONFIG = Symbol("FIREBASE_AUTH_CONFIG");

