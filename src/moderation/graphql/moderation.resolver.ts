import {
  Args,
  Context,
  ID,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from "@nestjs/graphql";
import type { GqlContext } from "../../graphql/graphql.module";
import { requireAdmin } from "../../graphql/gql-auth";
import { PrismaService } from "../../prisma/prisma.service";
import { BanAction, BanType } from "@prisma/client";
import { ModerationService } from "../moderation.service";
import { ModerationEvent } from "./types/moderation-event.type";
import { BanUserInput } from "./inputs/ban-user.input";
import { UserAdmin } from "./types/user-admin.type";

@Resolver(() => ModerationEvent)
export class ModerationResolver {
  constructor(
    private readonly moderationService: ModerationService,
    private readonly prisma: PrismaService,
  ) {}

  private toEvent(row: {
    id: string;
    userId: string;
    moderatorId: string;
    action: BanAction;
    banType: BanType | null;
    reason: string | null;
    bannedUntil: Date | null;
    createdAt: Date;
  }): ModerationEvent {
    return {
      id: row.id,
      userId: row.userId,
      moderatorId: row.moderatorId,
      action: row.action,
      banType: row.banType,
      reason: row.reason ?? null,
      bannedUntil: row.bannedUntil ?? null,
      createdAt: row.createdAt,
    };
  }

  @Query(() => [ModerationEvent], {
    description: "List moderation events for a user (admin only)",
  })
  async moderationEventsForUser(
    @Args("userId", { type: () => ID }) userId: string,
    @Context() ctx: GqlContext,
  ) {
    requireAdmin(ctx.req);
    const rows = await this.moderationService.listForUser(userId);
    return rows.map((r) => this.toEvent(r));
  }

  @Mutation(() => ModerationEvent, { description: "Ban a user (admin only)" })
  async banUser(
    @Args("input") input: BanUserInput,
    @Context() ctx: GqlContext,
  ) {
    const moderator = requireAdmin(ctx.req);
    const banType =
      input.banType === "TEMPORARY" ? BanType.TEMPORARY : BanType.PERMANENT;
    const row = await this.moderationService.createAction({
      userId: input.userId,
      moderatorId: moderator.id,
      action: BanAction.BANNED,
      banType,
      reason: input.reason,
      bannedUntil: input.bannedUntil,
    });
    return this.toEvent(row);
  }

  @Mutation(() => ModerationEvent, {
    description: "Unban a user (admin only)",
  })
  async unbanUser(
    @Args("userId", { type: () => ID }) userId: string,
    @Args("reason", { type: () => String, nullable: true })
    reason: string | null,
    @Context() ctx: GqlContext,
  ) {
    const moderator = requireAdmin(ctx.req);
    const row = await this.moderationService.createAction({
      userId,
      moderatorId: moderator.id,
      action: BanAction.UNBANNED,
      reason: reason ?? undefined,
    });
    return this.toEvent(row);
  }

  @ResolveField(() => UserAdmin, {
    name: "user",
    description: "Target user (admin only)",
    nullable: true,
  })
  async user(@Parent() event: ModerationEvent, @Context() ctx: GqlContext) {
    requireAdmin(ctx.req);
    const row = await this.prisma.user.findUnique({
      where: { id: event.userId },
      select: { id: true, email: true, username: true, role: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      role: String(row.role),
    };
  }

  @ResolveField(() => UserAdmin, {
    name: "moderator",
    description: "Moderator user (admin only)",
    nullable: true,
  })
  async moderator(
    @Parent() event: ModerationEvent,
    @Context() ctx: GqlContext,
  ) {
    requireAdmin(ctx.req);
    const row = await this.prisma.user.findUnique({
      where: { id: event.moderatorId },
      select: { id: true, email: true, username: true, role: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      role: String(row.role),
    };
  }
}
