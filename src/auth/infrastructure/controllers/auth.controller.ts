import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpStatus,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../../../application/services/auth.service';

import { User } from './decorators/user.decorator';
import { Roles } from './decorators/roles.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import {
  RegisterUserDto,
  LoginUserDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  CreateSuperAdminDto,
} from './dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import type { CurrentUser } from './interface/current-user.interfaces';
import { UserRole } from './enums/user-roles.enum';
import { UserMapper } from './mappers/user.mapper';
import { IPHelper } from '@MR_CHANGO/shared/helpers/ip.helper';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Registrar un nuevo usuario' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 201, description: 'Usuario registrado exitosamente.' })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos.' })
  @ApiResponse({ status: 409, description: 'El usuario ya existe.' })
  @Roles(UserRole.SUPERADMIN)
  @UseGuards(AuthGuard, RolesGuard)
  register(
    @Body() registerUserDto: RegisterUserDto,
    @Req() req: Request,
    @User() currentUser: CurrentUser,
  ) {
    const ipAddress = IPHelper.getClientIP(req);
    const userAgent = req.headers['user-agent'] || 'unknown';
    const user = UserMapper.toDomain(registerUserDto);
    return this.authService.register(
      user,
      currentUser.id,
      ipAddress,
      userAgent,
    );
  }

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiResponse({ status: 200, description: 'Login exitoso.' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas.' })
  @ApiBody({ type: LoginUserDto })
  login(@Body() loginUserDto: LoginUserDto, @Req() req: Request) {
    // Extraer IP address y User Agent del request
    const ipAddress = IPHelper.getClientIP(req);
    const userAgent = req.headers['user-agent'] || 'unknown';

    return this.authService.login(
      loginUserDto.username,
      loginUserDto.password,
      loginUserDto.branchOfficeId,
      ipAddress,
      userAgent,
    );
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Renovar token de acceso' })
  @ApiResponse({ status: 200, description: 'Token renovado exitosamente.' })
  @ApiResponse({ status: 401, description: 'Refresh token inválido.' })
  @ApiBody({ type: RefreshTokenDto })
  refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto.refreshToken);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Cerrar sesión' })
  @ApiResponse({ status: 200, description: 'Logout exitoso.' })
  @ApiResponse({ status: 401, description: 'Refresh token inválido.' })
  @ApiBody({ type: RefreshTokenDto })
  logout(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.logout(refreshTokenDto.refreshToken);
  }

  /*   @Get('profile')
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Perfil del usuario.' })
  @ApiUnauthorizedResponse({ description: 'Token no válido.' })
  @UseGuards(AuthGuard)
  getProfile(@User() user: CurrentUser) {
    return user;
  }
 */
  @Post('cleanup-tokens')
  @ApiOperation({
    summary: 'Limpiar tokens revocados y expirados (Solo Admins)',
  })
  @ApiBearerAuth('access-token')
  @ApiResponse({
    status: 200,
    description: 'Tokens limpiados exitosamente.',
    schema: {
      example: {
        status: 200,
        message: 'Tokens limpiados exitosamente',
        data: { deletedCount: 15 },
        timestamp: '2024-08-25T10:30:00.000Z',
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token no válido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos de administrador.' })
  @Roles(UserRole.ADMIN)
  @UseGuards(AuthGuard, RolesGuard)
  async cleanupTokens(@User() user: CurrentUser) {
    const result = await this.authService.cleanupAllRevokedTokens();
    return {
      status: HttpStatus.OK,
      message: 'Tokens limpiados exitosamente',
      data: result,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Solicitar restablecimiento de contraseña' })
  @ApiResponse({
    status: 200,
    description: 'Solicitud procesada exitosamente.',
    schema: {
      example: {
        status: 200,
        message:
          'Si el email existe, recibirás un enlace para restablecer tu contraseña',
        data: null,
        timestamp: '2024-08-25T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos.' })
  @ApiBody({ type: ForgotPasswordDto })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return await this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Restablecer contraseña con token' })
  @ApiResponse({
    status: 200,
    description: 'Contraseña restablecida exitosamente.',
    schema: {
      example: {
        status: 200,
        message: 'Contraseña restablecida exitosamente',
        data: null,
        timestamp: '2024-08-25T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Token inválido o datos incorrectos.',
  })
  @ApiBody({ type: ResetPasswordDto })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return await this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
      resetPasswordDto.confirmPassword,
    );
  }

  @Post('create-initial-superadmin')
  @ApiOperation({
    summary: 'Crear el primer SUPERADMIN del sistema',
    description:
      'Este endpoint solo funciona cuando no existe ningún SUPERADMIN en el sistema. Se usa para inicializar el sistema por primera vez.',
  })
  @ApiResponse({
    status: 201,
    description: 'SUPERADMIN inicial creado exitosamente.',
    schema: {
      example: {
        status: 201,
        message: 'SUPERADMIN inicial creado exitosamente',
        data: {
          user: {
            id: 'uuid-here',
            username: 'superadmin',
            email: 'superadmin@empresa.com',
            branch_office_id: 'branch-uuid',
            allowed_branches: [],
            roles: ['SUPERADMIN'],
          },
          accessToken: 'jwt-token-here',
          refreshToken: 'refresh-token-here',
          expiresIn: 3600,
        },
        timestamp: '2024-10-07T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Ya existe un SUPERADMIN en el sistema o datos inválidos.',
  })
  @ApiBody({ type: CreateSuperAdminDto })
  async createInitialSuperAdmin(
    @Body() createSuperAdminDto: CreateSuperAdminDto,
    @Req() req: Request,
  ) {
    const ipAddress = IPHelper.getClientIP(req);
    const userAgent = req.headers['user-agent'] || 'unknown';

    return this.authService.createInitialSuperAdmin(
      createSuperAdminDto.email,
      createSuperAdminDto.username,
      createSuperAdminDto.password,
      createSuperAdminDto.branchOfficeId,
      ipAddress,
      userAgent,
    );
  }
}
