import {
  ForbiddenException,
  Injectable,
  NotFoundException,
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

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly moderationService: ModerationService,
  ) {}

  private readonly eventsSubject = new Subject<MessageEvent>();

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

  async findAll(options?: { userId?: string }) {
    return this.prisma.post.findMany({
      where: options?.userId ? { userId: options.userId } : undefined,
      select: {
        id: true,
        recipientName: true,
        content: true,
        color: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async countAll(options?: { userId?: string }) {
    return this.prisma.post.count({
      where: options?.userId ? { userId: options.userId } : undefined,
    });
  }

  async listPaged(options: {
    page: number;
    pageSize: number;
    userId?: string;
  }) {
    const where = options.userId ? { userId: options.userId } : undefined;
    return this.prisma.post.findMany({
      where,
      select: {
        id: true,
        recipientName: true,
        content: true,
        color: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (options.page - 1) * options.pageSize,
      take: options.pageSize,
    });
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        recipientName: true,
        content: true,
        color: true,
        createdAt: true,
      },
    });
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
