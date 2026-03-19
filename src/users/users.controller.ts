import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Query,
  Render,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AUTH_COOKIE_NAME } from "../auth/auth.constants";
import { RequireAuthGuard } from "../auth/guards/require-auth.guard";
import { UpdateMeDto } from "./dto/update-me.dto";
import { UsersService } from "./users.service";
import { FirebaseAuthService } from "../auth/firebase/firebase-auth.service";

@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly firebaseAuthService: FirebaseAuthService,
  ) {}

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
  getMe(@Req() req: Request, @Query("delete_error") deleteError?: string) {
    return {
      ...this.pageModel(req, "Account", "/users/me", [
        "/scripts/toster.js",
        "/scripts/me_page.js",
      ]),
      me: {
        email: req.user!.email,
        username: req.user!.username || "",
      },
      deleteError: deleteError ? String(deleteError) : null,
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
    const uid = req.user?.authUserId ?? null;
    if (uid) {
      try {
        await this.firebaseAuthService.deleteFirebaseUser(uid);
      } catch (err) {
        const msg =
          err && typeof err === "object" && "message" in err
            ? String((err as any).message)
            : "Failed to delete Firebase account";
        // Keep the session so the user can retry.
        res.redirect(
          303,
          `/users/me?delete_error=${encodeURIComponent(msg)}`,
        );
        return;
      }
    }

    await this.usersService.deleteMe(req.user!.id);
    res.clearCookie(AUTH_COOKIE_NAME);
    res.redirect(303, "/posts?account_deleted=1");
  }
}
