import { IsString, Matches, MaxLength, MinLength } from "class-validator";

export class UpdateMeDto {
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[a-z0-9_]+$/i, {
    message: "Username may contain only letters, numbers and underscore",
  })
  username!: string;
}
