import { Module } from "@nestjs/common";
import { CacheModule } from "@nestjs/cache-manager";
import { AuthModule } from "../auth/auth.module";
import { ModerationModule } from "../moderation/moderation.module";
import { PostsService } from "./posts.service";
import { PostsController } from "./posts.controller";
import { PostsPagesController } from "./posts.pages.controller";
import { PostsApiController } from "./posts.api.controller";
import { PostsResolver } from "./graphql/posts.resolver";
import { StorageModule } from "../storage/storage.module";

@Module({
  imports: [
    CacheModule.register({
      ttl: 5, // seconds
      max: 200,
    }),
    StorageModule,
    AuthModule,
    ModerationModule,
  ],
  controllers: [PostsController, PostsPagesController, PostsApiController],
  providers: [PostsService, PostsResolver],
})
export class PostsModule {}
