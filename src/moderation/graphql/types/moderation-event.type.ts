import { Field, ID, ObjectType } from "@nestjs/graphql";
import { GraphQLISODateTime } from "@nestjs/graphql";

@ObjectType({ description: "Moderation audit event (ban/unban)" })
export class ModerationEvent {
  @Field(() => ID, { description: "Event id (UUID)" })
  id!: string;

  @Field(() => ID, { description: "Target user id (UUID)" })
  userId!: string;

  @Field(() => ID, { description: "Moderator id (UUID)" })
  moderatorId!: string;

  @Field(() => String, { description: 'Action ("BANNED" or "UNBANNED")' })
  action!: string;

  @Field(() => String, { description: "Ban type", nullable: true })
  banType!: string | null;

  @Field(() => String, { description: "Reason", nullable: true })
  reason!: string | null;

  @Field(() => GraphQLISODateTime, { description: "Ban until", nullable: true })
  bannedUntil!: Date | null;

  @Field(() => GraphQLISODateTime, { description: "Event timestamp" })
  createdAt!: Date;
}
