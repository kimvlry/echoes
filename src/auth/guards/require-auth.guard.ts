import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request, Response } from "express";

@Injectable()
export class RequireAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    if (req.user) {
      return true;
    }

    const nextUrl = req.originalUrl;
    const next = encodeURIComponent(nextUrl || "/posts");
    res.redirect(303, `/auth/login?next=${next}`);
    return false;
  }
}
