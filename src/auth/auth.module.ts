import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { ModerationModule } from "../moderation/moderation.module";
import { AuthApiController } from "./auth.api.controller";

@Module({
  imports: [ModerationModule],
  controllers: [AuthController, AuthApiController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
