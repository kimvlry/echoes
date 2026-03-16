import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { UserRole } from "@prisma/client";

@Injectable()
export class ApiAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!req.user) {
      throw new UnauthorizedException("Authentication required");
    }
    if (req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Admin role required");
    }
    return true;
  }
}
