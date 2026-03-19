import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
  UseFilters,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Moderation } from "@prisma/client";
import { ApiAdminGuard } from "../api/guards/api-admin.guard";
import { ApiExceptionFilter } from "../api/api-exception.filter";
import { ApiErrorDto } from "../api/dto/api-error.dto";
import { CreateModerationRequestDto } from "./api/dto/create-moderation.request.dto";
import { ModerationDto } from "./api/dto/moderation.dto";
import type { Request } from "express";
import { ModerationService } from "./moderation.service";

@ApiTags("moderations")
@Controller("api/moderations")
@UseFilters(ApiExceptionFilter)
export class ModerationsApiController {
  constructor(private readonly moderationService: ModerationService) {}

  private toDto(m: Moderation): ModerationDto {
    return {
      id: m.id,
      userId: m.userId,
      moderatorId: m.moderatorId,
      action: String(m.action),
      banType: m.banType ? String(m.banType) : null,
      reason: m.reason ?? null,
      bannedUntil: m.bannedUntil ? m.bannedUntil.toISOString() : null,
      createdAt: m.createdAt.toISOString(),
    };
  }

  @Post()
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Create moderation action (admin)" })
  @ApiResponse({ status: 201, type: ModerationDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async create(@Body() dto: CreateModerationRequestDto, @Req() req: Request) {
    const row = await this.moderationService.createAction({
      userId: dto.userId,
      moderatorId: req.user!.id,
      action: dto.action,
      banType: dto.banType,
      reason: dto.reason,
      bannedUntil: dto.bannedUntil,
    });
    return this.toDto(row);
  }

  @Get("users/:userId")
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "List moderation events for a user (admin)" })
  @ApiResponse({ status: 200, type: ModerationDto, isArray: true })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async listForUser(@Param("userId") userId: string) {
    const rows = await this.moderationService.listForUser(userId);
    return rows.map((m) => this.toDto(m));
  }

  @Get(":id")
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Get moderation event by id (admin)" })
  @ApiResponse({ status: 200, type: ModerationDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async get(@Param("id") id: string) {
    const row = await this.moderationService.findOne(id);
    return this.toDto(row);
  }

  @Get("users/:userId/:id")
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({
    summary: "Get moderation event by id within user (admin)",
  })
  @ApiResponse({ status: 200, type: ModerationDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async getForUser(@Param("userId") userId: string, @Param("id") id: string) {
    const row = await this.moderationService.findOneForUser(userId, id);
    return this.toDto(row);
  }
}
