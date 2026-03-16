import { Field, InputType } from "@nestjs/graphql";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

@InputType({ description: "Login credentials" })
export class LoginInput {
  @Field({ description: "Email" })
  @IsEmail()
  email!: string;

  @Field({ description: "Password" })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password!: string;
}
