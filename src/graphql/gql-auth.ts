import { UnauthorizedException, ForbiddenException } from "@nestjs/common";
import type { Request } from "express";
import { UserRole } from "@prisma/client";

export function requireUser(req: Request) {
  if (!req.user) {
    throw new UnauthorizedException("Authentication required");
  }
  return req.user;
}

export function requireAdmin(req: Request) {
  const user = requireUser(req);
  if (user.role !== UserRole.ADMIN) {
    throw new ForbiddenException("Admin role required");
  }
  return user;
}
