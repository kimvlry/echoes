import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";

@Injectable()
export class ApiAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.user) {
      return true;
    }
    throw new UnauthorizedException("Authentication required");
  }
}
