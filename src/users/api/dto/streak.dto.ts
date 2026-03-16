import { ApiProperty } from "@nestjs/swagger";

export class StreakDto {
  @ApiProperty({ description: "Current consecutive active days", example: 3 })
  currentDays!: number;

  @ApiProperty({ description: "Best streak length", example: 10 })
  bestDays!: number;

  @ApiProperty({
    nullable: true,
    description: "Last activity timestamp (UTC)",
    example: "2026-03-14T12:34:56.000Z",
  })
  lastActiveAt!: string | null;
}
