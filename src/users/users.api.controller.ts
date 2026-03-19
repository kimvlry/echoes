import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  UseGuards,
  UseFilters,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { ApiAuthGuard } from "../api/guards/api-auth.guard";
import { ApiAdminGuard } from "../api/guards/api-admin.guard";
import { clampInt, setPaginationLinks } from "../api/pagination";
import { UsersService } from "./users.service";
import { UpdateMeDto } from "./dto/update-me.dto";
import { UserDto } from "./api/dto/user.dto";
import { ListUsersQueryDto } from "./api/dto/list-users.query.dto";
import { ApiExceptionFilter } from "../api/api-exception.filter";
import { ApiErrorDto } from "../api/dto/api-error.dto";
import { StreakDto } from "./api/dto/streak.dto";
import { FirebaseAuthService } from "../auth/firebase/firebase-auth.service";

@ApiTags("users")
@Controller("api/users")
@UseFilters(ApiExceptionFilter)
export class UsersApiController {
  constructor(
    private readonly usersService: UsersService,
    private readonly firebaseAuthService: FirebaseAuthService,
  ) {}

  private toDto(user: UserRow): UserDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username ?? null,
      role: user.role,
      createdAt:
        user.createdAt instanceof Date
          ? user.createdAt.toISOString()
          : String(user.createdAt),
      totalPosts: Number(user.totalPosts ?? 0),
    };
  }

  @Get()
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "List users (paginated)" })
  @ApiHeader({
    name: "Link",
    required: false,
    description:
      'Pagination links, e.g. </api/users?page=2&pageSize=20>; rel="next"',
  })
  @ApiResponse({ status: 200, type: UserDto, isArray: true })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async list(
    @Query() query: ListUsersQueryDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const page = clampInt(query.page ?? 1, 1, 1_000_000);
    const pageSize = clampInt(query.pageSize ?? 20, 1, 100);

    const total = await this.usersService.countAll();
    setPaginationLinks(req, res, { page, pageSize }, total);

    const users = await this.usersService.listPaged({ page, pageSize });

    return users.map((u) => this.toDto(u));
  }

  @Get("me")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Get current user" })
  @ApiResponse({ status: 200, type: UserDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  async me(@Req() req: Request) {
    const user = await this.usersService.findOne(req.user!.id);
    return this.toDto(user);
  }

  @Get("me/streak")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Get current user's streak" })
  @ApiResponse({ status: 200, type: StreakDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  async myStreak(@Req() req: Request): Promise<StreakDto> {
    const streak = await this.usersService.getStreak(req.user!.id);
    return {
      currentDays: streak.currentDays,
      bestDays: streak.bestDays,
      lastActiveAt: streak.lastActiveAt
        ? streak.lastActiveAt.toISOString()
        : null,
    };
  }

  @Patch("me")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Update current user" })
  @ApiResponse({ status: 200, type: UserDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  async patchMe(@Req() req: Request, @Body() dto: UpdateMeDto) {
    const user = await this.usersService.updateMe(req.user!.id, dto);
    return this.toDto(user);
  }

  @Delete("me")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Delete current user (cascade posts)" })
  @ApiResponse({ status: 204, description: "No Content" })
  @ApiResponse({ status: 401, type: ApiErrorDto })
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
        throw new ServiceUnavailableException(msg);
      }
    }
    await this.usersService.deleteMe(req.user!.id);
    res.clearCookie("fbSession");
    res.status(204).send();
  }

  @Get(":id")
  @UseGuards(ApiAdminGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Get user by id" })
  @ApiResponse({ status: 200, type: UserDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async get(@Param("id") id: string) {
    const user = await this.usersService.findOne(id);
    return this.toDto(user);
  }
}

type UserRow = {
  id: string;
  email: string;
  username: string | null;
  role: UserRole;
  createdAt: Date;
  totalPosts: number;
};
