import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {ConfigService} from "@nestjs/config";
import {NestExpressApplication} from "@nestjs/platform-express";
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const port = configService.get('port') ?? 3000;
  app.useStaticAssets(join(__dirname, '..', 'public'));
  await app.listen(Number(port));
  console.log(`app available at http://localhost:${port}`);
  console.log(`static frontend available at http://localhost:${port}/index.html`);
}
bootstrap();
