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
import { AUTH_COOKIE_NAME, AUTH_SESSION_TTL_MS } from "./auth.constants";
import { AuthService } from "./auth.service";
import { createSignedSession } from "./signed-session";
import { AuthUserDto } from "./api/dto/auth-user.dto";
import { LoginRequestDto } from "./api/dto/login.request.dto";
import { RegisterRequestDto } from "./api/dto/register.request.dto";

@ApiTags("auth")
@Controller("api/auth")
@UseFilters(ApiExceptionFilter)
export class AuthApiController {
  constructor(private readonly authService: AuthService) {}

  private sessionSecret() {
    return process.env.SESSION_SECRET ?? "dev-session-secret";
  }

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
    res.status(201).json(this.toDto(user));
  }

  @Post("login")
  @ApiOperation({ summary: "Login and set session cookie" })
  @ApiResponse({ status: 200, type: AuthUserDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async login(@Body() dto: LoginRequestDto, @Res() res: Response) {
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
    res.status(200).json(this.toDto(user));
  }

  @Post("logout")
  @ApiOperation({ summary: "Logout and clear session cookie" })
  @ApiResponse({ status: 204, description: "No Content" })
  logout(@Res() res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME);
    res.status(204).send();
  }

  @Get("me")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("session")
  @ApiOperation({ summary: "Get current user from session" })
  @ApiResponse({ status: 200, type: AuthUserDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  me(@Req() req: Request) {
    return this.toDto(req.user!);
  }
}
