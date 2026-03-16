import {
  Body,
  Controller,
  Delete,
  Get,
  FileTypeValidator,
  MaxFileSizeValidator,
  Param,
  Patch,
  Post,
  ParseFilePipe,
  Render,
  Req,
  Res,
  Sse,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { RequireAuthGuard } from "../auth/guards/require-auth.guard";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { PostsService } from "./posts.service";
import type { Observable } from "rxjs";
import type { MessageEvent } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { StorageService } from "../storage/storage.service";

@Controller("posts")
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly storageService: StorageService,
  ) {}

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
        hasImage: !!p.imageKey,
        isPreview: true,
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
        hasImage: !!p.imageKey,
        isPreview: true,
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

    const imageUrl =
      post.imageKey && this.storageService.isEnabled()
        ? await this.storageService.getSignedImageUrl(post.imageKey)
        : null;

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
        hasImage: !!post.imageKey,
        isPreview: false,
        imageUrl,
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
        hasImage: !!post.imageKey,
      },
    };
  }

  @Post()
  @UseGuards(RequireAuthGuard)
  @UseInterceptors(
    FileInterceptor("image", {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async create(
    @Body() createPostDto: CreatePostDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp|gif)$/ }),
        ],
      }),
    )
    file: Express.Multer.File | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const post = await this.postsService.create(req.user!, createPostDto);
    if (file) {
      await this.postsService.attachImageToPost({
        postId: post.id,
        user: req.user!,
        file,
      });
    }
    res.redirect(303, `/posts/${post.id}?created=1`);
  }

  @Patch(":id")
  @UseGuards(RequireAuthGuard)
  @UseInterceptors(
    FileInterceptor("image", {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async update(
    @Param("id") id: string,
    @Body() updatePostDto: UpdatePostDto,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp|gif)$/ }),
        ],
      }),
    )
    file: Express.Multer.File | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const post = await this.postsService.update(id, req.user!, updatePostDto);
    if (file) {
      await this.postsService.attachImageToPost({
        postId: post.id,
        user: req.user!,
        file,
      });
    } else {
      const removeImage =
        String(updatePostDto.removeImage || "")
          .trim()
          .toLowerCase() === "on" ||
        String(updatePostDto.removeImage || "")
          .trim()
          .toLowerCase() === "true" ||
        String(updatePostDto.removeImage || "")
          .trim()
          .toLowerCase() === "1";
      if (removeImage) {
        await this.postsService.detachImageFromPost({
          postId: post.id,
          user: req.user!,
        });
      }
    }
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
