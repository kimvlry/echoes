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
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { FirebaseAuthService } from "./firebase/firebase-auth.service";
import {
  FIREBASE_AUTH_CONFIG,
  type FirebaseAuthConfig,
} from "./firebase/firebase-auth.config";
import { Inject } from "@nestjs/common";
import { HttpException } from "@nestjs/common";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly firebaseAuthService: FirebaseAuthService,
    @Inject(FIREBASE_AUTH_CONFIG) private readonly fbConfig: FirebaseAuthConfig,
  ) {}

  @Get("login")
  @Render("pages/auth/login")
  getLogin(@Query("next") next?: string, @Query("error") error?: string) {
    return {
      title: "Log in",
      currentPage: "auth",
      currentPath: "/auth/login",
      user: { isAuthenticated: false },
      streak: null,
      next: next ?? "/posts",
      error: error ? String(error) : null,
    };
  }

  @Post("login")
  async postLogin(
    @Body() dto: LoginDto,
    @Query("next") next: string | undefined,
    @Res() res: Response,
  ) {
    try {
      const login = await this.firebaseAuthService.signIn(
        dto.email,
        dto.password,
      );
      // Ensure local DB user exists / linked.
      await this.firebaseAuthService.getOrCreateLocalUser({
        uid: login.uid,
        email: login.email,
      });

      const sessionCookie = await this.firebaseAuthService.createSessionCookie(
        login.idToken,
      );
      res.cookie(this.fbConfig.sessionCookieName, sessionCookie, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: this.fbConfig.sessionTtlMs,
      });
      res.redirect(303, next || "/posts");
    } catch (err) {
      const msg =
        err instanceof HttpException
          ? (err.getResponse() as any)?.message ?? err.message
          : "Login failed";
      res.redirect(
        303,
        `/auth/login?next=${encodeURIComponent(next || "/posts")}&error=${encodeURIComponent(
          String(msg),
        )}`,
      );
    }
  }

  @Get("register")
  @Render("pages/auth/register")
  getRegister(@Query("next") next?: string, @Query("error") error?: string) {
    return {
      title: "Sign up",
      currentPage: "auth",
      currentPath: "/auth/register",
      user: { isAuthenticated: false },
      streak: null,
      next: next ?? "/posts",
      error: error ? String(error) : null,
    };
  }

  @Post("register")
  async postRegister(
    @Body() dto: RegisterDto,
    @Query("next") next: string | undefined,
    @Res() res: Response,
  ) {
    try {
      const signup = await this.firebaseAuthService.signUp(
        dto.email,
        dto.password,
      );
      await this.firebaseAuthService.getOrCreateLocalUser({
        uid: signup.uid,
        email: signup.email,
      });

      const sessionCookie = await this.firebaseAuthService.createSessionCookie(
        signup.idToken,
      );
      res.cookie(this.fbConfig.sessionCookieName, sessionCookie, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: this.fbConfig.sessionTtlMs,
      });
      res.redirect(303, next || "/posts");
    } catch (err) {
      const msg =
        err instanceof HttpException
          ? (err.getResponse() as any)?.message ?? err.message
          : "Registration failed";
      res.redirect(
        303,
        `/auth/register?next=${encodeURIComponent(
          next || "/posts",
        )}&error=${encodeURIComponent(String(msg))}`,
      );
    }
  }

  @Post("logout")
  postLogout(@Req() req: Request, @Res() res: Response) {
    void req;
    res.clearCookie(this.fbConfig.sessionCookieName);
    res.redirect(303, "/posts");
  }
}
