import { Injectable, NotFoundException } from "@nestjs/common";
import { BanAction, BanType } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { BadRequestException } from "@nestjs/common";

@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async createAction(input: {
    userId: string;
    moderatorId: string;
    action: BanAction;
    banType?: BanType;
    reason?: string;
    bannedUntil?: Date;
  }) {
    if (input.action === BanAction.BANNED) {
      if (!input.banType) {
        throw new BadRequestException("banType is required for BANNED action");
      }
      if (
        input.banType === BanType.TEMPORARY &&
        (!input.bannedUntil || input.bannedUntil.getTime() <= Date.now())
      ) {
        throw new BadRequestException(
          "bannedUntil must be a future date for TEMPORARY bans",
        );
      }
    }

    if (input.action === BanAction.UNBANNED) {
      input.banType = undefined;
      input.bannedUntil = undefined;
    }

    return this.prisma.moderation.create({
      data: {
        userId: input.userId,
        moderatorId: input.moderatorId,
        action: input.action,
        banType: input.banType,
        reason: input.reason,
        bannedUntil: input.bannedUntil,
      },
    });
  }

  async isBanned(userId: string): Promise<boolean> {
    const last = await this.prisma.moderation.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { action: true, banType: true, bannedUntil: true },
    });

    if (!last) {
      return false;
    }
    if (last.action === BanAction.UNBANNED) {
      return false;
    }
    if (last.action !== BanAction.BANNED) {
      return false;
    }
    if (last.banType === BanType.PERMANENT) {
      return true;
    }
    if (last.banType === BanType.TEMPORARY) {
      return !!last.bannedUntil && last.bannedUntil.getTime() > Date.now();
    }
    return false;
  }

  async listForUser(userId: string) {
    return this.prisma.moderation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async findOne(id: string) {
    const row = await this.prisma.moderation.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException("Moderation event not found");
    }
    return row;
  }

  async findOneForUser(userId: string, id: string) {
    const row = await this.findOne(id);
    if (row.userId !== userId) {
      throw new NotFoundException("Moderation event not found");
    }
    return row;
  }
}
