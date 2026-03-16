import { Field, ID, InputType } from "@nestjs/graphql";
import { GraphQLISODateTime } from "@nestjs/graphql";
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

@InputType({ description: "Admin ban input" })
export class BanUserInput {
  @Field(() => ID, { description: "Target user id" })
  userId!: string;

  @Field({ description: 'Ban type ("TEMPORARY" or "PERMANENT")' })
  @IsString()
  @IsIn(["TEMPORARY", "PERMANENT"])
  banType!: string;

  @Field({ description: "Reason", nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @Field(() => GraphQLISODateTime, {
    description: "Required for TEMPORARY bans",
    nullable: true,
  })
  bannedUntil?: Date;
}
