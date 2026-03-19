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
import { FirebaseAuthModule } from "./auth/firebase/firebase-auth.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    FirebaseAuthModule.forRoot({
      apiKey: process.env.FIREBASE_API_KEY ?? "",
      projectId: process.env.FIREBASE_PROJECT_ID ?? "",
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
      privateKey: process.env.FIREBASE_PRIVATE_KEY ?? "",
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
