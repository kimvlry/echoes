import { ApiProperty } from "@nestjs/swagger";

export class ApiErrorDto {
  @ApiProperty({ example: "Bad Request" })
  error!: string;

  @ApiProperty({
    description: "Human-readable message (or array of validation errors)",
    example: "Validation failed",
  })
  message!: string | string[];

  @ApiProperty({ example: "/api/posts" })
  path!: string;

  @ApiProperty({ example: "2026-03-14T12:34:56.000Z" })
  timestamp!: string;
}
