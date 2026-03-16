import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Render,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AUTH_COOKIE_NAME, AUTH_SESSION_TTL_MS } from "./auth.constants";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { AuthService } from "./auth.service";
import { createSignedSession } from "./signed-session";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private sessionSecret() {
    return process.env.SESSION_SECRET ?? "dev-session-secret";
  }

  @Get("login")
  @Render("pages/auth/login")
  getLogin(@Query("next") next?: string) {
    return {
      title: "Log in",
      currentPage: "auth",
      currentPath: "/auth/login",
      user: { isAuthenticated: false },
      streak: null,
      next: next ?? "/posts",
    };
  }

  @Post("login")
  async postLogin(
    @Body() dto: LoginDto,
    @Query("next") next: string | undefined,
    @Res() res: Response,
  ) {
    const { user } = await this.authService.login(dto.email, dto.password);
    const token = createSignedSession(
      user.id,
      AUTH_SESSION_TTL_MS,
      this.sessionSecret(),
    );
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: AUTH_SESSION_TTL_MS,
    });
    res.redirect(303, next || "/posts");
  }

  @Get("register")
  @Render("pages/auth/register")
  getRegister(@Query("next") next?: string) {
    return {
      title: "Sign up",
      currentPage: "auth",
      currentPath: "/auth/register",
      user: { isAuthenticated: false },
      streak: null,
      next: next ?? "/posts",
    };
  }

  @Post("register")
  async postRegister(
    @Body() dto: RegisterDto,
    @Query("next") next: string | undefined,
    @Res() res: Response,
  ) {
    const { user } = await this.authService.register(dto.email, dto.password);
    const token = createSignedSession(
      user.id,
      AUTH_SESSION_TTL_MS,
      this.sessionSecret(),
    );
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: AUTH_SESSION_TTL_MS,
    });
    res.redirect(303, next || "/posts");
  }

  @Post("logout")
  postLogout(@Req() req: Request, @Res() res: Response) {
    void req;
    res.clearCookie(AUTH_COOKIE_NAME);
    res.redirect(303, "/posts");
  }
}
