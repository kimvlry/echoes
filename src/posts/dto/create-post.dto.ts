import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreatePostDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  recipientName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(400)
  content!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  colorClass?: string;
}
