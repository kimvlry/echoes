import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
  UseFilters,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Request, Response } from "express";
import { ApiExceptionFilter } from "../api/api-exception.filter";
import { ApiErrorDto } from "../api/dto/api-error.dto";
import { ApiAuthGuard } from "../api/guards/api-auth.guard";
import { AuthUserDto } from "./api/dto/auth-user.dto";
import { LoginRequestDto } from "./api/dto/login.request.dto";
import { RegisterRequestDto } from "./api/dto/register.request.dto";
import { FirebaseAuthService } from "./firebase/firebase-auth.service";
import {
  FIREBASE_AUTH_CONFIG,
  type FirebaseAuthConfig,
} from "./firebase/firebase-auth.config";
import { Inject } from "@nestjs/common";

@ApiTags("auth")
@Controller("api/auth")
@UseFilters(ApiExceptionFilter)
export class AuthApiController {
  constructor(
    private readonly firebaseAuthService: FirebaseAuthService,
    @Inject(FIREBASE_AUTH_CONFIG) private readonly fbConfig: FirebaseAuthConfig,
  ) {}

  private toDto(user: {
    id: string;
    email: string;
    username: string | null;
    role: string;
  }): AuthUserDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username ?? null,
      role: String(user.role),
    };
  }

  @Post("register")
  @ApiOperation({ summary: "Register and set session cookie" })
  @ApiResponse({ status: 201, type: AuthUserDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 409, type: ApiErrorDto })
  async register(@Body() dto: RegisterRequestDto, @Res() res: Response) {
    const signup = await this.firebaseAuthService.signUp(
      dto.email,
      dto.password,
    );
    const user = await this.firebaseAuthService.getOrCreateLocalUser({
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
    res.status(201).json(this.toDto(user));
  }

  @Post("login")
  @ApiOperation({ summary: "Login and set session cookie" })
  @ApiResponse({ status: 200, type: AuthUserDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async login(@Body() dto: LoginRequestDto, @Res() res: Response) {
    const login = await this.firebaseAuthService.signIn(dto.email, dto.password);
    const user = await this.firebaseAuthService.getOrCreateLocalUser({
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
    res.status(200).json(this.toDto(user));
  }

  @Post("logout")
  @ApiOperation({ summary: "Logout and clear session cookie" })
  @ApiResponse({ status: 204, description: "No Content" })
  logout(@Res() res: Response) {
    res.clearCookie(this.fbConfig.sessionCookieName);
    res.status(204).send();
  }

  @Get("me")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Get current user from session" })
  @ApiResponse({ status: 200, type: AuthUserDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  me(@Req() req: Request) {
    return this.toDto(req.user!);
  }
}
