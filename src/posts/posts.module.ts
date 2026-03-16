import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ModerationModule } from "../moderation/moderation.module";
import { PostsService } from "./posts.service";
import { PostsController } from "./posts.controller";
import { PostsPagesController } from "./posts.pages.controller";
import { PostsApiController } from "./posts.api.controller";
import { PostsResolver } from "./graphql/posts.resolver";

@Module({
  imports: [AuthModule, ModerationModule],
  controllers: [PostsController, PostsPagesController, PostsApiController],
  providers: [PostsService, PostsResolver],
})
export class PostsModule {}
