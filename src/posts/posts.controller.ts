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
  Sse,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { RequireAuthGuard } from "../auth/guards/require-auth.guard";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { PostsService } from "./posts.service";
import type { Observable } from "rxjs";
import type { MessageEvent } from "@nestjs/common";

@Controller("posts")
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  private formatDate(date: Date) {
    return date.toISOString().slice(0, 10);
  }

  @Sse("events")
  sse(): Observable<MessageEvent> {
    return this.postsService.events();
  }

  private viewUser(req: Request) {
    if (!req.user) {
      return { isAuthenticated: false };
    }
    return {
      isAuthenticated: true,
      name: req.user.username || req.user.email,
    };
  }

  private pageModel(
    req: Request,
    title: string,
    currentPath: string,
    extraScripts: string[] = [],
  ) {
    return {
      title,
      currentPage: "home",
      currentPath,
      user: this.viewUser(req),
      streak: req.streak ?? null,
      extraScripts,
    };
  }

  @Get()
  @Render("pages/posts/index")
  async findAll(@Req() req: Request) {
    const posts = await this.postsService.findAll();
    return {
      ...this.pageModel(req, "The Gratitude Archive", "/posts", [
        "/scripts/feed_loader.js",
        "/scripts/search_filter.js",
        "/scripts/toster.js",
        "/scripts/posts_sse.js",
        "/scripts/posts_query_toasts.js",
      ]),
      posts: posts.map((p) => ({
        id: p.id,
        recipient: p.recipientName,
        text: p.content,
        colorClass: this.postsService.colorEnumToClass(p.color),
        date: this.formatDate(p.createdAt),
      })),
    };
  }

  @Get("mine")
  @UseGuards(RequireAuthGuard)
  @Render("pages/posts/index")
  async mine(@Req() req: Request) {
    const posts = await this.postsService.findAll({ userId: req.user!.id });
    return {
      ...this.pageModel(req, "My Posts", "/posts/mine", [
        "/scripts/feed_loader.js",
        "/scripts/search_filter.js",
        "/scripts/toster.js",
        "/scripts/posts_sse.js",
      ]),
      posts: posts.map((p) => ({
        id: p.id,
        recipient: p.recipientName,
        text: p.content,
        colorClass: this.postsService.colorEnumToClass(p.color),
        date: this.formatDate(p.createdAt),
      })),
    };
  }

  @Get("add")
  @UseGuards(RequireAuthGuard)
  @Render("pages/posts/add")
  getAdd(@Req() req: Request) {
    return {
      ...this.pageModel(req, "Create Post", "/posts/add", [
        "/scripts/card_constructor.js",
      ]),
      post: {
        recipient: "",
        text: "",
        colorClass: "bg-white",
      },
    };
  }

  @Get(":id")
  @Render("pages/posts/show")
  async findOne(@Param("id") id: string, @Req() req: Request) {
    const post = await this.postsService.findOne(id);
    const canEdit =
      !!req.user &&
      (req.user.role === UserRole.ADMIN || req.user.id === post.userId);

    return {
      ...this.pageModel(req, `Post #${id}`, `/posts/${id}`, [
        "/scripts/toster.js",
        "/scripts/posts_sse.js",
        "/scripts/post_submit_toast.js",
      ]),
      post: {
        id: post.id,
        recipient: post.recipientName,
        text: post.content,
        colorClass: this.postsService.colorEnumToClass(post.color),
        date: this.formatDate(post.createdAt),
      },
      canEdit,
    };
  }

  @Get(":id/edit")
  @UseGuards(RequireAuthGuard)
  @Render("pages/posts/edit")
  async getEdit(@Param("id") id: string, @Req() req: Request) {
    const post = await this.postsService.findOne(id);
    this.postsService.ensureCanEdit(post, req.user!);

    return {
      ...this.pageModel(req, `Edit Post #${id}`, `/posts/${id}/edit`, [
        "/scripts/card_constructor.js",
      ]),
      post: {
        id: post.id,
        recipient: post.recipientName,
        text: post.content,
        colorClass: this.postsService.colorEnumToClass(post.color),
      },
    };
  }

  @Post()
  @UseGuards(RequireAuthGuard)
  async create(
    @Body() createPostDto: CreatePostDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const post = await this.postsService.create(req.user!, createPostDto);
    res.redirect(303, `/posts/${post.id}?created=1`);
  }

  @Patch(":id")
  @UseGuards(RequireAuthGuard)
  async update(
    @Param("id") id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const post = await this.postsService.update(id, req.user!, updatePostDto);
    res.redirect(303, `/posts/${post.id}`);
  }

  @Delete(":id")
  @UseGuards(RequireAuthGuard)
  async remove(
    @Param("id") id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.postsService.remove(id, req.user!);
    res.redirect(303, "/posts");
  }
}
