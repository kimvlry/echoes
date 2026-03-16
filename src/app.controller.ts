import { Controller, Get, Render, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";

@Controller()
export class AppController {
  private viewUser(req: Request) {
    if (!req.user) {
      return { isAuthenticated: false };
    }
    return { isAuthenticated: true, name: req.user.username || req.user.email };
  }

  private getPageModel(
    page: string,
    title: string,
    path: string,
    req: Request,
  ) {
    return {
      title,
      currentPage: page,
      currentPath: path,
      user: this.viewUser(req),
      streak: req.streak ?? null,
    };
  }

  @Get()
  getHomePage(@Res() res: Response) {
    res.redirect(303, "/posts");
  }

  @Get("about")
  @Render("pages/about")
  getAboutPage(@Req() req: Request) {
    return this.getPageModel(
      "about",
      "About - The Gratitude Archive",
      "/about",
      req,
    );
  }

  @Get("donate")
  @Render("pages/donate")
  getDonatePage(@Req() req: Request) {
    return this.getPageModel(
      "donate",
      "Donate - The Gratitude Archive",
      "/donate",
      req,
    );
  }

  @Get("terms")
  @Render("pages/terms")
  getTermsPage(@Req() req: Request) {
    return this.getPageModel(
      "terms",
      "Terms - The Gratitude Archive",
      "/terms",
      req,
    );
  }
}
