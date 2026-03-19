import { UserRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string | null;
        role: UserRole;
        authUserId?: string | null;
      };
      streak?: {
        currentDays: number;
        bestDays: number;
        lastActiveAt: Date | null;
      };
    }
  }
}

export {};
