import { Field, InputType } from "@nestjs/graphql";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

@InputType({ description: "Input to submit a new gratitude post" })
export class SubmitPostInput {
  @Field({ description: "Recipient name", nullable: false })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  recipientName!: string;

  @Field({ description: "Post content", nullable: false })
  @IsString()
  @MinLength(1)
  @MaxLength(400)
  content!: string;

  @Field({
    description: 'Card color class (e.g. "bg-blue")',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  colorClass?: string;
}
