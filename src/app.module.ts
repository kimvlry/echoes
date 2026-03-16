import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import configuration from "./config/configuration";
import { PrismaModule } from "./prisma/prisma.module";
import { ModerationModule } from "./moderation/moderation.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { PostsModule } from "./posts/posts.module";
import { SessionMiddleware } from "./auth/session.middleware";
import { AppGraphqlModule } from "./graphql/graphql.module";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { ElapsedTimeInterceptor } from "./common/interceptors/elapsed-time.interceptor";

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    PrismaModule,
    AppGraphqlModule,
    ModerationModule,
    AuthModule,
    UsersModule,
    PostsModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: ElapsedTimeInterceptor }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SessionMiddleware).forRoutes("*");
  }
}
