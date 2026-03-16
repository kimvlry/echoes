import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });
    if (existing) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(createUserDto.password, 12);
    return this.prisma.user.create({
      data: {
        id: randomUUID(),
        email: createUserDto.email,
        username: createUserDto.username,
        passwordHash,
        role: createUserDto.role,
      },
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

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    const passwordHash = updateUserDto.password
      ? await bcrypt.hash(updateUserDto.password, 12)
      : undefined;

    return this.prisma.user.update({
      where: { id },
      data: {
        email: updateUserDto.email,
        username: updateUserDto.username,
        role: updateUserDto.role,
        passwordHash,
      },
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

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.user.delete({
      where: { id },
      select: { id: true },
    });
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
