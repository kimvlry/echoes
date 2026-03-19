import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  UseFilters,
  UseInterceptors,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { PostColor } from "@prisma/client";
import type { Request, Response } from "express";
import { ApiAuthGuard } from "../api/guards/api-auth.guard";
import { ApiExceptionFilter } from "../api/api-exception.filter";
import { ApiErrorDto } from "../api/dto/api-error.dto";
import { clampInt, setPaginationLinks } from "../api/pagination";
import { PostsService } from "./posts.service";
import { CreatePostRequestDto } from "./api/dto/create-post.request.dto";
import { ListPostsQueryDto } from "./api/dto/list-posts.query.dto";
import { PostDto } from "./api/dto/post.dto";
import { UpdatePostRequestDto } from "./api/dto/update-post.request.dto";
import { EtagInterceptor } from "../common/interceptors/etag.interceptor";

@ApiTags("posts")
@Controller("api/posts")
@UseFilters(ApiExceptionFilter)
export class PostsApiController {
  constructor(private readonly postsService: PostsService) {}

  private toDto(post: PostRow): PostDto {
    return {
      id: post.id,
      recipientName: post.recipientName,
      content: post.content,
      colorClass: this.postsService.colorEnumToClass(post.color),
      createdAt: post.createdAt.toISOString(),
    };
  }

  @Get()
  @Header("Cache-Control", "public, max-age=3600")
  @UseInterceptors(EtagInterceptor)
  @ApiOperation({ summary: "List posts (paginated)" })
  @ApiHeader({
    name: "Link",
    required: false,
    description:
      'Pagination links, e.g. </api/posts?page=2&pageSize=20>; rel="next"',
  })
  @ApiResponse({ status: 200, type: PostDto, isArray: true })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  async list(
    @Query() query: ListPostsQueryDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const page = clampInt(query.page ?? 1, 1, 1_000_000);
    const pageSize = clampInt(query.pageSize ?? 20, 1, 100);

    const total = await this.postsService.countAll();
    setPaginationLinks(req, res, { page, pageSize }, total);

    const posts = await this.postsService.listPaged({ page, pageSize });

    return posts.map((p) => this.toDto(p));
  }

  @Get("me/mine")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "List my posts (paginated)" })
  @ApiHeader({
    name: "Link",
    required: false,
    description:
      'Pagination links, e.g. </api/posts/me/mine?page=2&pageSize=20>; rel="next"',
  })
  @ApiResponse({ status: 200, type: PostDto, isArray: true })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  async mine(
    @Query() query: ListPostsQueryDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const page = clampInt(query.page ?? 1, 1, 1_000_000);
    const pageSize = clampInt(query.pageSize ?? 20, 1, 100);
    const userId = req.user!.id;

    const total = await this.postsService.countAll({ userId });
    setPaginationLinks(req, res, { page, pageSize }, total);

    const posts = await this.postsService.listPaged({ page, pageSize, userId });
    return posts.map((p) => this.toDto(p));
  }

  @Get(":id")
  @Header("Cache-Control", "public, max-age=3600")
  @UseInterceptors(EtagInterceptor)
  @ApiOperation({ summary: "Get post by id" })
  @ApiResponse({ status: 200, type: PostDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async get(@Param("id") id: string) {
    const post = await this.postsService.findOne(id);
    return this.toDto(post);
  }

  @Post()
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Create post (auth required)" })
  @ApiResponse({ status: 201, type: PostDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  async create(
    @Body() dto: CreatePostRequestDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const post = await this.postsService.create(req.user!, dto);
    res.status(201).json(this.toDto(post));
  }

  @Patch(":id")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Update post by id (auth required)" })
  @ApiResponse({ status: 200, type: PostDto })
  @ApiResponse({ status: 400, type: ApiErrorDto })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async update(
    @Param("id") id: string,
    @Body() dto: UpdatePostRequestDto,
    @Req() req: Request,
  ) {
    const post = await this.postsService.update(id, req.user!, dto);
    return this.toDto(post);
  }

  @Delete(":id")
  @UseGuards(ApiAuthGuard)
  @ApiCookieAuth("fbSession")
  @ApiOperation({ summary: "Delete post by id (auth required)" })
  @ApiResponse({ status: 204, description: "No Content" })
  @ApiResponse({ status: 401, type: ApiErrorDto })
  @ApiResponse({ status: 403, type: ApiErrorDto })
  @ApiResponse({ status: 404, type: ApiErrorDto })
  async remove(
    @Param("id") id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.postsService.remove(id, req.user!);
    res.status(204).send();
  }
}

type PostRow = {
  id: string;
  recipientName: string;
  content: string;
  color: PostColor;
  createdAt: Date;
};
