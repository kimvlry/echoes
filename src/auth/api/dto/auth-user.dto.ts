import { ApiProperty } from "@nestjs/swagger";

export class AuthUserDto {
  @ApiProperty({ format: "uuid" })
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ nullable: true })
  username!: string | null;

  @ApiProperty({ example: "USER" })
  role!: string;
}
