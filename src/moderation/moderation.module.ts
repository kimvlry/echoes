import { Module } from "@nestjs/common";
import { ModerationService } from "./moderation.service";
import { ModerationsApiController } from "./moderations.api.controller";

@Module({
  controllers: [ModerationsApiController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
