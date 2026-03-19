import { Args, Context, Mutation, Query, Resolver } from "@nestjs/graphql";
import type { GqlContext } from "../../graphql/graphql.module";
import { requireUser } from "../../graphql/gql-auth";
import { AUTH_COOKIE_NAME } from "../../auth/auth.constants";
import { UsersService } from "../users.service";
import { FirebaseAuthService } from "../../auth/firebase/firebase-auth.service";
import { UserMe } from "./types/user-me.type";
import { Streak } from "./types/streak.type";
import { UpdateUsernameInput } from "./inputs/update-username.input";

@Resolver(() => UserMe)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly firebaseAuthService: FirebaseAuthService,
  ) {}

  private toUserMe(row: {
    id: string;
    email: string;
    username: string | null;
    role: unknown;
    createdAt: Date;
    totalPosts: number;
  }): UserMe {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      role: String(row.role),
      createdAt: row.createdAt,
      totalPosts: row.totalPosts,
    };
  }

  @Query(() => UserMe, {
    nullable: true,
    description: "Current user profile (or null)",
  })
  async me(@Context() ctx: GqlContext): Promise<UserMe | null> {
    if (!ctx.req.user) return null;
    const row = await this.usersService.findOne(ctx.req.user.id);
    return this.toUserMe(row);
  }

  @Query(() => Streak, {
    description: "Current user's streak (auth required)",
  })
  async myStreak(@Context() ctx: GqlContext): Promise<Streak> {
    const user = requireUser(ctx.req);
    const row = await this.usersService.getStreak(user.id);
    return {
      currentDays: row.currentDays,
      bestDays: row.bestDays,
      lastActiveAt: row.lastActiveAt,
    };
  }

  @Mutation(() => UserMe, { description: "Update my username (auth required)" })
  async updateMyUsername(
    @Args("input") input: UpdateUsernameInput,
    @Context() ctx: GqlContext,
  ): Promise<UserMe> {
    const user = requireUser(ctx.req);
    const row = await this.usersService.updateMe(user.id, {
      username: input.username,
    });
    return this.toUserMe(row);
  }

  @Mutation(() => Boolean, {
    description: "Delete my account (cascade posts) and clear session cookie",
  })
  async deleteMyAccount(@Context() ctx: GqlContext): Promise<boolean> {
    const user = requireUser(ctx.req);
    if (user.authUserId) {
      await this.firebaseAuthService.deleteFirebaseUser(user.authUserId);
    }
    await this.usersService.deleteMe(user.id);
    ctx.res.clearCookie(AUTH_COOKIE_NAME);
    return true;
  }
}
