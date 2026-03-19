import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PostColor, UserRole } from "@prisma/client";
import { randomUUID } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "../auth/auth.service";
import { ModerationService } from "../moderation/moderation.service";
import { CreatePostDto } from "./dto/create-post.dto";
import { UpdatePostDto } from "./dto/update-post.dto";
import { Observable, Subject } from "rxjs";
import type { MessageEvent } from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";
import { StorageService } from "../storage/storage.service";

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly moderationService: ModerationService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly storageService: StorageService,
  ) {}

  private readonly eventsSubject = new Subject<MessageEvent>();
  private static readonly CACHE_TTL_SECONDS = 5;

  private async cacheGetOrSet<T>(
    key: string,
    loader: () => Promise<T>,
    ttlSeconds: number = PostsService.CACHE_TTL_SECONDS,
  ): Promise<T> {
    const cached = (await this.cache.get<T>(key)) as T | undefined;
    if (cached !== undefined) return cached;
    const value = await loader();
    await this.cache.set(key, value, ttlSeconds);
    return value;
  }

  events(): Observable<MessageEvent> {
    return this.eventsSubject.asObservable();
  }

  private emitPostCreated(post: {
    id: string;
    recipientName: string;
    content: string;
    color: PostColor;
  }) {
    this.eventsSubject.next({
      type: "post_created",
      data: {
        id: post.id,
        recipientName: post.recipientName,
        colorClass: this.colorEnumToClass(post.color),
      },
    });
  }

  private colorClassToEnum(colorClass?: string): PostColor {
    const normalized = String(colorClass || "bg-white")
      .trim()
      .toLowerCase()
      .replace(/^bg-/, "");

    switch (normalized) {
      case "white":
        return PostColor.WHITE;
      case "black":
        return PostColor.BLACK;
      case "cian":
      case "cyan":
        return PostColor.CYAN;
      case "blue":
        return PostColor.BLUE;
      case "green":
        return PostColor.GREEN;
      case "yellow":
        return PostColor.YELLOW;
      case "orange":
        return PostColor.ORANGE;
      case "purple":
        return PostColor.PURPLE;
      case "pink":
        return PostColor.PINK;
      case "gray":
      case "grey":
        return PostColor.GRAY;
      default:
        return PostColor.WHITE;
    }
  }

  colorEnumToClass(color: PostColor): string {
    switch (color) {
      case PostColor.WHITE:
        return "bg-white";
      case PostColor.BLACK:
        return "bg-black";
      case PostColor.CYAN:
        return "bg-cian";
      case PostColor.BLUE:
        return "bg-blue";
      case PostColor.GREEN:
        return "bg-green";
      case PostColor.YELLOW:
        return "bg-yellow";
      case PostColor.ORANGE:
        return "bg-orange";
      case PostColor.PURPLE:
        return "bg-purple";
      case PostColor.PINK:
        return "bg-pink";
      case PostColor.GRAY:
        return "bg-gray";
      default:
        return "bg-white";
    }
  }

  async create(user: { id: string }, dto: CreatePostDto) {
    if (await this.moderationService.isBanned(user.id)) {
      throw new ForbiddenException("User is banned");
    }

    const postId = randomUUID();
    const color = this.colorClassToEnum(dto.colorClass);

    const [post] = await this.prisma.$transaction([
      this.prisma.post.create({
        data: {
          id: postId,
          userId: user.id,
          color,
          content: dto.content,
          recipientName: dto.recipientName,
        },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { totalPosts: { increment: 1 } },
        select: { id: true },
      }),
    ]);

    await this.authService.touchStreak(user.id);
    this.emitPostCreated(post);
    return post;
  }

  async attachImageToPost(params: {
    postId: string;
    user: { id: string; role: UserRole };
    file: Express.Multer.File;
  }) {
    if (await this.moderationService.isBanned(params.user.id)) {
      throw new ForbiddenException("User is banned");
    }

    const post = await this.findOne(params.postId);
    this.ensureCanEdit(post, params.user);

    if (!this.storageService.isEnabled()) {
      throw new ServiceUnavailableException(
        "Object storage is not configured (CLOUD_BUCKET is missing)",
      );
    }

    const oldKey = post.imageKey ?? null;
    const { key: newKey } = await this.storageService.uploadPostImage({
      postId: params.postId,
      bytes: params.file.buffer,
      contentType: params.file.mimetype,
    });

    try {
      const updated = await this.prisma.post.update({
        where: { id: params.postId },
        data: { imageKey: newKey },
        select: { id: true, imageKey: true },
      });

      if (oldKey && oldKey !== newKey) {
        await this.storageService.deleteObjectSafe(oldKey);
      }
      return updated;
    } catch (err) {
      // Avoid leaving orphaned uploads if DB update fails.
      try {
        await this.storageService.deleteObjectSafe(newKey);
      } catch {
        // ignore
      }
      throw err;
    }
  }

  async detachImageFromPost(params: {
    postId: string;
    user: { id: string; role: UserRole };
  }) {
    const post = await this.findOne(params.postId);
    this.ensureCanEdit(post, params.user);
    if (post.imageKey && this.storageService.isEnabled()) {
      try {
        await this.storageService.deleteObjectSafe(post.imageKey);
      } catch {
        throw new ServiceUnavailableException(
          "Failed to delete image from object storage",
        );
      }
    }
    return this.prisma.post.update({
      where: { id: params.postId },
      data: { imageKey: null },
      select: { id: true, imageKey: true },
    });
  }

  async findAll(options?: { userId?: string }) {
    return this.prisma.post.findMany({
      where: options?.userId ? { userId: options.userId } : undefined,
      select: {
        id: true,
        recipientName: true,
        content: true,
        color: true,
        imageKey: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async countAll(options?: { userId?: string }) {
    if (options?.userId) {
      return this.prisma.post.count({ where: { userId: options.userId } });
    }
    return this.cacheGetOrSet("posts:countAll", () =>
      this.prisma.post.count({}),
    );
  }

  async listPaged(options: {
    page: number;
    pageSize: number;
    userId?: string;
  }) {
    const where = options.userId ? { userId: options.userId } : undefined;
    if (where) {
      return this.prisma.post.findMany({
        where,
        select: {
          id: true,
          recipientName: true,
          content: true,
          color: true,
          imageKey: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (options.page - 1) * options.pageSize,
        take: options.pageSize,
      });
    }

    const key = `posts:listPaged:${options.page}:${options.pageSize}`;
    return this.cacheGetOrSet(key, () =>
      this.prisma.post.findMany({
        select: {
          id: true,
          recipientName: true,
          content: true,
          color: true,
          imageKey: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (options.page - 1) * options.pageSize,
        take: options.pageSize,
      }),
    );
  }

  async findOne(id: string) {
    const key = `posts:findOne:${id}`;
    const post = await this.cacheGetOrSet(key, () =>
      this.prisma.post.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          recipientName: true,
          content: true,
          color: true,
          imageKey: true,
          createdAt: true,
        },
      }),
    );
    if (!post) {
      throw new NotFoundException("Post not found");
    }
    return post;
  }

  ensureCanEdit(
    post: { userId: string },
    user: { id: string; role: UserRole },
  ) {
    if (user.role === UserRole.ADMIN) {
      return;
    }
    if (post.userId !== user.id) {
      throw new ForbiddenException("Not allowed");
    }
  }

  async update(
    id: string,
    user: { id: string; role: UserRole },
    dto: UpdatePostDto,
  ) {
    if (await this.moderationService.isBanned(user.id)) {
      throw new ForbiddenException("User is banned");
    }

    const existing = await this.findOne(id);
    this.ensureCanEdit(existing, user);

    const color = dto.colorClass
      ? this.colorClassToEnum(dto.colorClass)
      : undefined;

    return this.prisma.post.update({
      where: { id },
      data: {
        recipientName: dto.recipientName,
        content: dto.content,
        color,
      },
      select: {
        id: true,
        recipientName: true,
        content: true,
        color: true,
        createdAt: true,
      },
    });
  }

  async remove(id: string, user: { id: string; role: UserRole }) {
    if (await this.moderationService.isBanned(user.id)) {
      throw new ForbiddenException("User is banned");
    }

    const existing = await this.findOne(id);
    this.ensureCanEdit(existing, user);

    if (existing.imageKey && this.storageService.isEnabled()) {
      try {
        await this.storageService.deleteObjectSafe(existing.imageKey);
      } catch {
        throw new ServiceUnavailableException(
          "Failed to delete image from object storage",
        );
      }
    }

    await this.prisma.$transaction([
      this.prisma.post.delete({ where: { id } }),
      this.prisma.user.update({
        where: { id: existing.userId },
        data: { totalPosts: { decrement: 1 } },
        select: { id: true },
      }),
    ]);

    return { id };
  }
}
