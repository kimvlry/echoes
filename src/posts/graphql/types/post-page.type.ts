import { Field, Int, ObjectType } from "@nestjs/graphql";
import { Post } from "./post.type";

@ObjectType({ description: "Paginated posts response" })
export class PostPage {
  @Field(() => [Post], { description: "Page items" })
  items!: Post[];

  @Field(() => Int, { description: "Current page (1-based)" })
  page!: number;

  @Field(() => Int, { description: "Items per page" })
  pageSize!: number;

  @Field(() => Int, { description: "Total items" })
  totalItems!: number;

  @Field(() => Int, { description: "Total pages" })
  totalPages!: number;
}
