import { ApiProperty } from "@nestjs/swagger";

export class UserDto {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ nullable: true })
  username!: string | null;

  @ApiProperty({ example: "user" })
  role!: string;

  @ApiProperty({ example: "2026-03-14T12:34:56.000Z" })
  createdAt!: string;

  @ApiProperty()
  totalPosts!: number;
}
