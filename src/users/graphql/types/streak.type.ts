import { Field, Int, ObjectType } from "@nestjs/graphql";
import { GraphQLISODateTime } from "@nestjs/graphql";

@ObjectType({ description: "User activity streak" })
export class Streak {
  @Field(() => Int, { description: "Current consecutive active days" })
  currentDays!: number;

  @Field(() => Int, { description: "Best streak" })
  bestDays!: number;

  @Field(() => GraphQLISODateTime, {
    description: "Last activity timestamp",
    nullable: true,
  })
  lastActiveAt!: Date | null;
}
