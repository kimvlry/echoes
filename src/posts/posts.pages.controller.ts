import { Controller, Get, Param, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { RequireAuthGuard } from "../auth/guards/require-auth.guard";

@Controller()
export class PostsPagesController {
  @Get("card-constructor")
  @UseGuards(RequireAuthGuard)
  redirectConstructor(@Res() res: Response) {
    res.redirect(303, "/posts/add");
  }

  @Get("post/:id")
  redirectLegacyPost(@Param("id") id: string, @Res() res: Response) {
    res.redirect(303, `/posts/${id}`);
  }
}
