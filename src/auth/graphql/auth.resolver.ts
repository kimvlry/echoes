import { Args, Context, Mutation, Query, Resolver } from "@nestjs/graphql";
import type { GqlContext } from "../../graphql/graphql.module";
import { AUTH_COOKIE_NAME, AUTH_SESSION_TTL_MS } from "../auth.constants";
import { AuthService } from "../auth.service";
import { createSignedSession } from "../signed-session";
import { AuthUser } from "./types/auth-user.type";
import { LoginInput } from "./inputs/login.input";
import { RegisterInput } from "./inputs/register.input";

@Resolver(() => AuthUser)
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  private sessionSecret() {
    return process.env.SESSION_SECRET ?? "dev-session-secret";
  }

  private toAuthUser(user: {
    id: string;
    email: string;
    username: string | null;
    role: unknown;
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      role: String(user.role),
    };
  }

  @Query(() => AuthUser, {
    nullable: true,
    description: "Current authenticated user (or null)",
  })
  me(@Context() ctx: GqlContext): AuthUser | null {
    if (!ctx.req.user) return null;
    return this.toAuthUser(ctx.req.user);
  }

  @Mutation(() => AuthUser, {
    description: "Register user, set session cookie, return current user",
  })
  async register(
    @Args("input") input: RegisterInput,
    @Context() ctx: GqlContext,
  ): Promise<AuthUser> {
    const { user } = await this.authService.register(
      input.email,
      input.password,
    );
    const token = createSignedSession(
      user.id,
      AUTH_SESSION_TTL_MS,
      this.sessionSecret(),
    );
    ctx.res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: AUTH_SESSION_TTL_MS,
    });
    return this.toAuthUser(user);
  }

  @Mutation(() => AuthUser, {
    description: "Login, set session cookie, return current user",
  })
  async login(
    @Args("input") input: LoginInput,
    @Context() ctx: GqlContext,
  ): Promise<AuthUser> {
    const { user } = await this.authService.login(input.email, input.password);
    const token = createSignedSession(
      user.id,
      AUTH_SESSION_TTL_MS,
      this.sessionSecret(),
    );
    ctx.res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: AUTH_SESSION_TTL_MS,
    });
    return this.toAuthUser(user);
  }

  @Mutation(() => Boolean, { description: "Logout and clear session cookie" })
  logout(@Context() ctx: GqlContext): boolean {
    ctx.res.clearCookie(AUTH_COOKIE_NAME);
    return true;
  }
}
