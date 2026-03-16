import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { UsersApiController } from "./users.api.controller";
import { UsersResolver } from "./graphql/users.resolver";

@Module({
  controllers: [UsersController, UsersApiController],
  providers: [UsersService, UsersResolver],
})
export class UsersModule {}
