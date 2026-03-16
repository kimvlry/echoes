import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { BanAction, BanType } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateModerationRequestDto {
  @ApiProperty({ format: "uuid" })
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: BanAction })
  @IsEnum(BanAction)
  action!: BanAction;

  @ApiPropertyOptional({ enum: BanType })
  @IsOptional()
  @IsEnum(BanType)
  banType?: BanType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @ApiPropertyOptional({
    description: "Required for temporary bans",
    type: String,
  })
  @IsOptional()
  @Type(() => Date)
  bannedUntil?: Date;
}
