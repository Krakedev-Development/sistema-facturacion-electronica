import { User } from '@MR_CHANGO/shared/auth/domain/model/User';
import { PrismaService } from '@MR_CHANGO/shared/database/prisma.service';
import { Injectable } from '@nestjs/common';
import { UserMapper } from '@MR_CHANGO/shared/auth/infrastructure/controllers/mappers/user.mapper';
import { PrismaClient, roles_enum, status_enum } from '@prisma/client';
import { AuthRepositoryPort } from '@MR_CHANGO/shared/auth/application/ports/out/auth-repository.port';

@Injectable()
export class AuthRepositoryAdapter implements AuthRepositoryPort {
  constructor(private readonly prismaService: PrismaService) {}
  findAllBranchOffices(): Promise<any[]> {
    const branchOffices = this.prismaService.branch_offices.findMany({
      select: {
        id: true,
      },
    });
    return branchOffices;
  }
  findBranchOfficeById(branchOfficeId: string): Promise<any | null> {
    const branchOffice = this.prismaService.branch_offices.findUnique({
      where: {
        id: branchOfficeId,
      },
      select: {
        id: true,
      },
    });
    return branchOffice;
  }
  async findUserByAllowedBranch(
    username: string,
    branchOffice: string,
  ): Promise<User | null> {
    const existingUser = await this.prismaService.users.findFirst({
      where: {
        username: username,
        allowed_branches: {
          has: branchOffice,
        },
      },
    });
    return existingUser ? UserMapper.entityToDomain(existingUser) : null;
  }

  async createUser(user: User, prisma?: PrismaClient): Promise<User> {
    prisma = prisma ?? this.prismaService;

    const userToPersist = UserMapper.toPersistence(user);

    const { id, status, roles, ...rest } = userToPersist;
    const newUser = await prisma.users.create({
      data: {
        id,
        status: status as status_enum,
        roles: roles as roles_enum[],
        ...rest,
      },
    });
    return UserMapper.entityToDomain(newUser);
  }

  async findUserByEmail(
    email: string,
    branchOffice?: string,
  ): Promise<User | null> {
    let whereClause: any = { email: email };
    if (branchOffice) {
      whereClause = {
        email: email,
        OR: [
          { branch_office_id: branchOffice },
          { allowed_branches: { has: branchOffice } },
        ],
      };
    }

    const existingUser = await this.prismaService.users.findFirst({
      where: whereClause,
    });

    return existingUser ? UserMapper.entityToDomain(existingUser) : null;
  }

  async findUserByUsername(
    username: string,
    branchOffice?: string,
  ): Promise<User | null> {
    let whereClause: any = { username: username };
    if (branchOffice) {
      whereClause = {
        username: username,
        OR: [
          { branch_office_id: branchOffice },
          { allowed_branches: { has: branchOffice } },
        ],
      };
    }

    const existingUser = await this.prismaService.users.findFirst({
      where: whereClause,
    });

    return existingUser ? UserMapper.entityToDomain(existingUser) : null;
  }

  async deleteRefreshTokenByUserId(
    user_id: string,
    prisma?: PrismaClient,
  ): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const now = new Date();
    const deletedToken = await prisma.passwordEncrypted.deleteMany({
      where: {
        id_usuario: user_id,
        OR: [
          { revocado: true }, // Tokens revocados
          { expires_at: { lt: now } }, // Tokens expirados
        ],
      },
    });
    return deletedToken;
  }
  async updateRefreshTokenById(id: string, prisma: PrismaClient): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const updatedToken = await prisma.passwordEncrypted.update({
      where: {
        id: id,
      },
      data: {
        revocado: true,
      },
    });
    return updatedToken;
  }

  async updateRefreshTokenByUserId(
    user_id: string,
    prisma?: PrismaClient,
  ): Promise<any> {
    prisma = prisma ?? this.prismaService;
    await this.prismaService.passwordEncrypted.updateMany({
      where: { id_usuario: user_id },
      data: { revocado: true },
    });
  }

  async createRefreshToken(
    token: string,
    userId: string,
    expiresAt: Date,
    prisma: PrismaClient,
  ): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const newRefreshToken = await prisma.passwordEncrypted.create({
      data: {
        refresh: token,
        id_usuario: userId,
        expires_at: expiresAt,
        revocado: false,
      },
    });
    return newRefreshToken;
  }

  async findRefreshToken(prisma: PrismaClient): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const refreshToken = await prisma.passwordEncrypted.findMany({
      where: {
        revocado: false,
      },
    });
    return refreshToken;
  }

  async findRefreshTokenByUserId(
    user_id: string,
    prisma?: PrismaClient,
  ): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const refreshToken = await prisma.passwordEncrypted.findFirst({
      where: {
        id_usuario: user_id,
        revocado: false,
      },
    });
    return refreshToken;
  }

  async deleteRefreshTokens(prisma?: PrismaClient): Promise<any> {
    prisma = prisma ?? this.prismaService;
    const now = new Date();
    const deletedTokens = await this.prismaService.passwordEncrypted.deleteMany({
      where: {
        OR: [
          { revocado: true }, // Tokens revocados
          { expires_at: { lt: now } }, // Tokens expirados
        ],
      },
    });
    return deletedTokens;
  }

  findUserById(user_id: string): Promise<User | null> {
    throw new Error('Method not implemented.');
  }
  async createPasswordResetToken(
    token: string,
    userId: string,
    expiresAt: Date,
  ): Promise<any> {
    await this.prismaService.password_reset_tokens.create({
      data: {
        token: token,
        user_id: userId,
        expires_at: expiresAt,
      },
    });
  }
  async findPasswordResetToken(token: string): Promise<any> {
    const passwordResetToken =
      await this.prismaService.password_reset_tokens.findUnique({
        where: { token },
        include: { user: true },
      });
    return passwordResetToken;
  }
  async updatePasswordResetTokenByUserId(userId: string): Promise<any> {
    await this.prismaService.password_reset_tokens.updateMany({
      where: { user_id: userId, used: false },
      data: { used: true },
    });
  }
  async updatePasswordResetTokenById(id: string): Promise<any> {
    await this.prismaService.password_reset_tokens.update({
      where: { id: id },
      data: { used: true },
    });
  }
  async deletePasswordResetTokenByUserId(userId: string): Promise<void> {
    await this.prismaService.password_reset_tokens.updateMany({
      where: {
        user_id: userId,
        used: false,
      },
      data: {
        used: true,
      },
    });
  }

  async updateUserPassword(
    userId: string,
    passwordHash: string,
    prisma?: PrismaClient,
  ): Promise<User> {
    prisma = prisma ?? this.prismaService;
    const updatedUser = await prisma.users.update({
      where: { id: userId },
      data: {
        password: passwordHash,
        updated_at: new Date(),
      },
    });
    return UserMapper.entityToDomain(updatedUser);
  }
}
