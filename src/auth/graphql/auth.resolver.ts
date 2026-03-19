import { Args, Context, Mutation, Query, Resolver } from "@nestjs/graphql";
import { Inject } from "@nestjs/common";
import type { GqlContext } from "../../graphql/graphql.module";
import { AuthUser } from "./types/auth-user.type";
import { LoginInput } from "./inputs/login.input";
import { RegisterInput } from "./inputs/register.input";
import { FirebaseAuthService } from "../firebase/firebase-auth.service";
import {
  FIREBASE_AUTH_CONFIG,
  type FirebaseAuthConfig,
} from "../firebase/firebase-auth.config";

@Resolver(() => AuthUser)
export class AuthResolver {
  constructor(
    private readonly firebaseAuthService: FirebaseAuthService,
    @Inject(FIREBASE_AUTH_CONFIG) private readonly fbConfig: FirebaseAuthConfig,
  ) {}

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
    const signup = await this.firebaseAuthService.signUp(
      input.email,
      input.password,
    );
    const user = await this.firebaseAuthService.getOrCreateLocalUser({
      uid: signup.uid,
      email: signup.email,
    });
    const sessionCookie = await this.firebaseAuthService.createSessionCookie(
      signup.idToken,
    );
    ctx.res.cookie(this.fbConfig.sessionCookieName, sessionCookie, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: this.fbConfig.sessionTtlMs,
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
    const login = await this.firebaseAuthService.signIn(
      input.email,
      input.password,
    );
    const user = await this.firebaseAuthService.getOrCreateLocalUser({
      uid: login.uid,
      email: login.email,
    });
    const sessionCookie = await this.firebaseAuthService.createSessionCookie(
      login.idToken,
    );
    ctx.res.cookie(this.fbConfig.sessionCookieName, sessionCookie, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: this.fbConfig.sessionTtlMs,
    });
    return this.toAuthUser(user);
  }

  @Mutation(() => Boolean, { description: "Logout and clear session cookie" })
  logout(@Context() ctx: GqlContext): boolean {
    ctx.res.clearCookie(this.fbConfig.sessionCookieName);
    return true;
  }
}
