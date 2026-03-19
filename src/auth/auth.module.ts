import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { AuthApiController } from "./auth.api.controller";
import { AuthResolver } from "./graphql/auth.resolver";

@Module({
  imports: [],
  controllers: [AuthController, AuthApiController],
  providers: [AuthService, AuthResolver],
  exports: [AuthService],
})
export class AuthModule {}
