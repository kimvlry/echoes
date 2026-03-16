import { ApiProperty } from "@nestjs/swagger";

export class PostDto {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty({ maxLength: 255 })
  recipientName!: string;

  @ApiProperty()
  content!: string;

  @ApiProperty({
    description: "UI color class, e.g. bg-blue",
    example: "bg-blue",
  })
  colorClass!: string;

  @ApiProperty({ example: "2026-03-14T12:34:56.000Z" })
  createdAt!: string;
}
