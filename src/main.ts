import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ConfigService } from "@nestjs/config";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";
import cookieParser from "cookie-parser";
import methodOverride from "method-override";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors({
    origin: true, // reflect request origin
    credentials: true,
  });

  app.use(cookieParser());
  app.use(methodOverride("_method"));

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.setBaseViewsDir(join(__dirname, "..", "views"));
  app.setViewEngine("pug");

  app.useStaticAssets(join(__dirname, "..", "public"));

  const configService = app.get(ConfigService);
  const port = configService.get<number>("port") ?? 3000;

  const swaggerConfig = new DocumentBuilder()
    .setTitle("echoes API")
    .setDescription("echoes RESTful API")
    .setVersion("1.0.0")
    .addCookieAuth("fbSession")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);

  await app.listen(port);
}
void bootstrap();
