import { Field, InputType } from "@nestjs/graphql";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

@InputType({ description: "Registration credentials" })
export class RegisterInput {
  @Field({ description: "Email" })
  @IsEmail()
  email!: string;

  @Field({ description: "Password" })
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password!: string;
}
