import { Field, InputType } from "@nestjs/graphql";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

@InputType({ description: "Input to edit an existing post" })
export class EditPostInput {
  @Field({ description: "Recipient name", nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  recipientName?: string;

  @Field({ description: "Post content", nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(400)
  content?: string;

  @Field({
    description: 'Card color class (e.g. "bg-green")',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  colorClass?: string;
}
