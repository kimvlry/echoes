import { Field, ID, ObjectType } from "@nestjs/graphql";
import { GraphQLISODateTime } from "@nestjs/graphql";

@ObjectType({ description: "Anonymous gratitude post" })
export class Post {
  @Field(() => ID, { description: "Post id (UUID)" })
  id!: string;

  @Field({ description: "Recipient name (shown publicly)" })
  recipientName!: string;

  @Field({ description: "Post content" })
  content!: string;

  @Field(() => String, {
    description: 'Card color class (e.g. "bg-pink")',
    nullable: true,
  })
  colorClass!: string | null;

  @Field(() => GraphQLISODateTime, { description: "Publication date/time" })
  createdAt!: Date;
}
