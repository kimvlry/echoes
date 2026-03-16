import { Args, ID, Mutation, Query, Resolver, Context } from "@nestjs/graphql";
import type { GqlContext } from "../../graphql/graphql.module";
import { requireUser } from "../../graphql/gql-auth";
import { PostsService } from "../posts.service";
import { Post } from "./types/post.type";
import { PostPage } from "./types/post-page.type";
import { SubmitPostInput } from "./inputs/submit-post.input";
import { EditPostInput } from "./inputs/edit-post.input";
import { PageArgs } from "./inputs/page.args";
import { PostColor } from "@prisma/client";

@Resolver(() => Post)
export class PostsResolver {
  constructor(private readonly postsService: PostsService) {}

  private toPost(row: {
    id: string;
    recipientName: string;
    content: string;
    color: PostColor;
    createdAt: Date;
  }): Post {
    return {
      id: row.id,
      recipientName: row.recipientName,
      content: row.content,
      colorClass: this.postsService.colorEnumToClass(row.color),
      createdAt: row.createdAt,
    };
  }

  @Query(() => PostPage, { description: "List public posts (paginated)" })
  async posts(@Args() args: PageArgs): Promise<PostPage> {
    const totalItems = await this.postsService.countAll();
    const totalPages = Math.max(1, Math.ceil(totalItems / args.pageSize));
    const page = Math.min(args.page, totalPages);
    const items = await this.postsService.listPaged({
      page,
      pageSize: args.pageSize,
    });
    return {
      items: items.map((p) => this.toPost(p)),
      page,
      pageSize: args.pageSize,
      totalItems,
      totalPages,
    };
  }

  @Query(() => Post, { description: "Get post by id" })
  async post(@Args("id", { type: () => ID }) id: string): Promise<Post> {
    const row = await this.postsService.findOne(id);
    return this.toPost(row);
  }

  @Query(() => PostPage, { description: "List my posts (paginated)" })
  async myPosts(@Args() args: PageArgs, @Context() ctx: GqlContext) {
    const user = requireUser(ctx.req);
    const totalItems = await this.postsService.countAll({ userId: user.id });
    const totalPages = Math.max(1, Math.ceil(totalItems / args.pageSize));
    const page = Math.min(args.page, totalPages);
    const items = await this.postsService.listPaged({
      page,
      pageSize: args.pageSize,
      userId: user.id,
    });
    return {
      items: items.map((p) => this.toPost(p)),
      page,
      pageSize: args.pageSize,
      totalItems,
      totalPages,
    };
  }

  @Mutation(() => Post, { description: "Submit a new post (auth required)" })
  async submitPost(
    @Args("input") input: SubmitPostInput,
    @Context() ctx: GqlContext,
  ) {
    const user = requireUser(ctx.req);
    const row = await this.postsService.create(user, input);
    return this.toPost(row);
  }

  @Mutation(() => Post, {
    description: "Edit an existing post (auth required)",
  })
  async editPost(
    @Args("postId", { type: () => ID }) postId: string,
    @Args("input") input: EditPostInput,
    @Context() ctx: GqlContext,
  ) {
    const user = requireUser(ctx.req);
    const row = await this.postsService.update(postId, user, input);
    return this.toPost(row);
  }

  @Mutation(() => Post, {
    description: "Change only the color of a post (auth required)",
  })
  async changePostColor(
    @Args("postId", { type: () => ID }) postId: string,
    @Args("colorClass") colorClass: string,
    @Context() ctx: GqlContext,
  ) {
    const user = requireUser(ctx.req);
    const row = await this.postsService.update(postId, user, { colorClass });
    return this.toPost(row);
  }

  @Mutation(() => Boolean, { description: "Delete a post (auth required)" })
  async deletePost(
    @Args("postId", { type: () => ID }) postId: string,
    @Context() ctx: GqlContext,
  ) {
    const user = requireUser(ctx.req);
    await this.postsService.remove(postId, user);
    return true;
  }
}
