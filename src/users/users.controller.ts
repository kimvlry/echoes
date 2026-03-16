import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Render,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AUTH_COOKIE_NAME } from "../auth/auth.constants";
import { RequireAuthGuard } from "../auth/guards/require-auth.guard";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private viewUser(req: Request) {
    if (!req.user) {
      return { isAuthenticated: false };
    }
    return { isAuthenticated: true, name: req.user.username || req.user.email };
  }

  private pageModel(
    req: Request,
    title: string,
    currentPath: string,
    extraScripts: string[] = [],
  ) {
    return {
      title,
      currentPage: "account",
      currentPath,
      user: this.viewUser(req),
      streak: req.streak ?? null,
      extraScripts,
    };
  }

  @Get("me")
  @UseGuards(RequireAuthGuard)
  @Render("pages/users/me")
  getMe(@Req() req: Request) {
    return {
      ...this.pageModel(req, "Account", "/users/me", [
        "/scripts/toster.js",
        "/scripts/me_page.js",
      ]),
      me: {
        email: req.user!.email,
        username: req.user!.username || "",
      },
    };
  }

  @Patch("me")
  @UseGuards(RequireAuthGuard)
  async patchMe(
    @Req() req: Request,
    @Body() dto: UpdateMeDto,
    @Res() res: Response,
  ) {
    await this.usersService.updateMe(req.user!.id, dto);
    res.redirect(303, "/users/me?updated=1");
  }

  @Delete("me")
  @UseGuards(RequireAuthGuard)
  async deleteMe(@Req() req: Request, @Res() res: Response) {
    await this.usersService.deleteMe(req.user!.id);
    res.clearCookie(AUTH_COOKIE_NAME);
    res.redirect(303, "/posts?account_deleted=1");
  }

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.usersService.remove(id);
  }
}
