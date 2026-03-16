import { Module } from "@nestjs/common";
import { ModerationService } from "./moderation.service";
import { ModerationsApiController } from "./moderations.api.controller";
import { ModerationResolver } from "./graphql/moderation.resolver";

@Module({
  controllers: [ModerationsApiController],
  providers: [ModerationService, ModerationResolver],
  exports: [ModerationService],
})
export class ModerationModule {}
