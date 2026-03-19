import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateMeDto } from "./dto/update-me.dto";
import { StorageService } from "../storage/storage.service";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        totalPosts: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async countAll() {
    return this.prisma.user.count();
  }

  async listPaged(options: { page: number; pageSize: number }) {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        totalPosts: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (options.page - 1) * options.pageSize,
      take: options.pageSize,
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        totalPosts: true,
      },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return user;
  }

  async updateMe(userId: string, dto: UpdateMeDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { username: dto.username },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        totalPosts: true,
      },
    });
  }

  async deleteMe(userId: string) {
    // Posts are deleted via FK cascade (Post.author has onDelete: Cascade).
    if (this.storageService.isEnabled()) {
      const keys = await this.prisma.post.findMany({
        where: { userId, imageKey: { not: null } },
        select: { imageKey: true },
      });
      const deletions = await Promise.allSettled(
        keys
          .map((k) => k.imageKey)
          .filter((k): k is string => typeof k === "string" && !!k)
          .map((key) => this.storageService.deleteObjectSafe(key)),
      );
      const failed = deletions.some((d) => d.status === "rejected");
      if (failed) {
        throw new ServiceUnavailableException(
          "Failed to delete one or more images from object storage",
        );
      }
    }

    await this.prisma.user.delete({ where: { id: userId } });
    return { id: userId };
  }

  async getStreak(userId: string) {
    const row = await this.prisma.streak.findUnique({
      where: { userId },
      select: { currentDays: true, bestDays: true, lastActiveAt: true },
    });
    return (
      row ?? {
        currentDays: 0,
        bestDays: 0,
        lastActiveAt: null,
      }
    );
  }
}
