import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ModerationDto {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ format: "uuid" })
  userId!: string;

  @ApiProperty({ format: "uuid" })
  moderatorId!: string;

  @ApiProperty({ example: "banned" })
  action!: string;

  @ApiPropertyOptional({ example: "temporary" })
  banType?: string | null;

  @ApiPropertyOptional()
  reason?: string | null;

  @ApiPropertyOptional({ example: "2026-03-20T00:00:00.000Z" })
  bannedUntil?: string | null;

  @ApiProperty({ example: "2026-03-14T12:34:56.000Z" })
  createdAt!: string;
}
