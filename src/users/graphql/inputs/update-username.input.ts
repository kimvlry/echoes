import { Field, InputType } from "@nestjs/graphql";
import { IsString, MaxLength, MinLength } from "class-validator";

@InputType({ description: "Update username input" })
export class UpdateUsernameInput {
  @Field({ description: "New username" })
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  username!: string;
}
