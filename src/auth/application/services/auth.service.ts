import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '@MR_CHANGO/shared/database/prisma.service';
import {
  ResourceAlreadyExistsException,
  ResourceNotFoundException,
  UsernameNotFoundException,
} from '@MR_CHANGO/common/exceptions';
import { LoggerService } from '@MR_CHANGO/shared/logger/logger.service';
import { BaseResponseDto } from '@MR_CHANGO/common/dtos/response.dto';
import { EmailService } from '@MR_CHANGO/shared/email/email.service';
import { audit_action_enum, PrismaClient } from '@prisma/client';
import type { AuthRepositoryPort } from '@MR_CHANGO/shared/auth/application/ports/out/auth-repository.port';
import { User } from '../../domain/model/User';
import { envs } from '@MR_CHANGO/shared/config/envs';
import { AccessAuditService } from '@MR_CHANGO/shared/audit/application/services/access-audit.service';
import { GeolocationService } from '@MR_CHANGO/shared/geolocation/geolocation.service';
import { DeviceInfoHelper } from '@MR_CHANGO/common/helpers/device-info.helper';
import { OperationAuditService } from '../../../audit/application/services/operation-audit.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private readonly prismaService: PrismaService,
    private readonly loggerService: LoggerService,
    private readonly emailService: EmailService,
    private readonly accessAuditService: AccessAuditService,
    private readonly operationAuditService: OperationAuditService,
    private readonly geolocationService: GeolocationService,

    @Inject('AuthRepositoryPort')
    private readonly authRepository: AuthRepositoryPort,
  ) {}

  async register(
    user: User,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<BaseResponseDto<any>> {
    try {
      const { email, password, username } = user;

      const branchOffices = await this.authRepository.findAllBranchOffices();

      if (branchOffices.length === 0) {
        throw new ResourceNotFoundException('No hay sucursales registradas');
      }

      // Verificar que la sucursal principal del usuario existe
      const branchOfficeFound = branchOffices.find(
        (bo) => bo.id === user.branch_office_id,
      );

      if (!branchOfficeFound) {
        throw new ResourceNotFoundException('La sucursal principal no existe');
      }

      // Verificar que todas las sucursales permitidas existen (si se proporcionaron)
      if (user.allowed_branches && user.allowed_branches.length > 0) {
        const invalidBranches = user.allowed_branches.filter(
          (allowedBranchId) =>
            !branchOffices.find((bo) => bo.id === allowedBranchId),
        );

        if (invalidBranches.length > 0) {
          throw new ResourceNotFoundException(
            `Las siguientes sucursales no existen: ${invalidBranches.join(', ')}`,
          );
        }
      }

      const existingUser = await this.authRepository.findUserByEmail(email);

      if (existingUser) {
        throw new ResourceAlreadyExistsException(
          'El usuario con este email ya existe',
        );
      }
      const existingUsername =
        await this.authRepository.findUserByUsername(username);

      if (existingUsername) {
        throw new ResourceAlreadyExistsException(
          'El usuario con este nombre de usuario ya existe',
        );
      }

      // Hashear la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      const { password: _, ...userDataWithoutPassword } = user;

      // Preparar los datos del usuario, convirtiendo birth_date a Date si existe
      const userData: any = {
        ...userDataWithoutPassword,
        password: hashedPassword,
      };

      // Ejecutar todas las operaciones en una transacción
      const result = await this.prismaService.$transaction(
        async (prisma: PrismaClient) => {
          const newUser = await this.authRepository.createUser(
            userData,
            prisma,
          );

          // Limpiar tokens revocados usando el prisma de la transacción
          await this.cleanupRevokedTokens(newUser.id, prisma);

          const newUserWithRole = {
            ...newUser,
          };

          const tokens = await this.generateTokens(newUserWithRole, prisma);

          await this.operationAuditService.createOperationAudit({
            user_id: userId,
            audit_action: audit_action_enum.CREATE,
            branch_offices_id: newUser.branch_office_id,
            ip_address: ipAddress,
            user_agent: userAgent,
            entity: 'users',
            entity_id: newUser.id,
            new_data: userData,
            description: ` User ${user.username} created`,
            prisma: prisma,
          });

          return { newUser, tokens };
        },
      );

      const { newUser, tokens } = result;

      // TODO: Implementar email de bienvenida para lavandería si es necesario
      // this.emailService
      //   .sendCustomNotification(newUser.email, newUser.username, '¡Bienvenido!', 'Tu cuenta ha sido creada')
      //   .catch((error) => {
      //     this.loggerService.error(
      //       `Error sending welcome email to ${newUser.email}`,
      //       error,
      //     );
      //   });

      const userResponse = {
        user: {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          branch_office_id: newUser.branch_office_id,
          allowed_branches: newUser.allowed_branches,
          roles: newUser.roles,
        },
        ...tokens,
      };

      return {
        status: HttpStatus.CREATED,
        message: 'Usuario registrado exitosamente',
        data: userResponse,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (
        error instanceof ResourceAlreadyExistsException ||
        error instanceof ResourceNotFoundException
      ) {
        throw error;
      }

      this.loggerService.error('Error en el registro de usuario', error);
      throw new BadRequestException('Error en el registro de usuario');
    }
  }

  async login(
    username: string,
    password: string,
    branchOfficeId?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<BaseResponseDto<any>> {
    let userId: string | null = null;

    try {
      // Primero intentar encontrar al usuario para verificar si es SUPERADMIN
      let user = await this.authRepository.findUserByEmail(username);

      if (!user) {
        user = await this.authRepository.findUserByUsername(username);
      }

      // Si no se encuentra el usuario globalmente, devolver error
      if (!user) {
        // Registrar intento de login fallido - usuario no encontrado
        const location = await this.geolocationService.getLocationFromIP(
          ipAddress || 'unknown',
        );
        const deviceInfo = DeviceInfoHelper.getDeviceInfo(
          userAgent || 'unknown',
        );

        await this.accessAuditService.createAccessAudit({
          user_id: null, // Usuario no encontrado
          audit_action: audit_action_enum.FAILED_LOGIN,
          ip_address: ipAddress || 'unknown',
          user_agent: userAgent || 'unknown',
          location: location,
          device_info: deviceInfo,
          success: false,
          failure_reason: `User not found - ${username}`,
        });

        throw new UsernameNotFoundException('Credenciales inválidas');
      }

      // Verificar si el usuario es SUPERADMIN
      const isSuperAdmin = user.roles && user.roles.includes('SUPERADMIN');

      // Si NO es SUPERADMIN, entonces branchOfficeId es obligatorio
      if (!isSuperAdmin) {
        if (!branchOfficeId) {
          throw new ResourceNotFoundException(
            'branchOfficeId es requerido para usuarios no SUPERADMIN',
          );
        }

        const branchOffices = await this.authRepository.findAllBranchOffices();

        if (branchOffices.length === 0) {
          throw new ResourceNotFoundException('No hay sucursales registradas');
        }

        const branchOfficeFound = branchOffices.find(
          (bo) => bo.id === branchOfficeId,
        );

        if (!branchOfficeFound) {
          throw new ResourceNotFoundException('La sucursal no existe');
        }

        // Para usuarios no SUPERADMIN, verificar que pertenezcan a la sucursal
        const hasAccessToBranch =
          user.branch_office_id === branchOfficeId ||
          (user.allowed_branches &&
            user.allowed_branches.includes(branchOfficeId));

        if (!hasAccessToBranch) {
          throw new UnauthorizedException('No tienes acceso a esta sucursal');
        }
      }
      // Si es SUPERADMIN, no necesita validación de sucursal

      userId = user.id;

      // Verificar contraseña
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        // Registrar intento de login fallido - contraseña incorrecta
        const location = await this.geolocationService.getLocationFromIP(
          ipAddress || 'unknown',
        );

        const deviceInfo = DeviceInfoHelper.getDeviceInfo(
          userAgent || 'unknown',
        );
        await this.accessAuditService.createAccessAudit({
          user_id: user.id,
          audit_action: audit_action_enum.FAILED_LOGIN,
          ip_address: ipAddress || 'unknown',
          user_agent: userAgent || 'unknown',
          location: location,
          device_info: deviceInfo,
          success: false,
          failure_reason: `Invalid password for user ${user.username}`,
        });

        throw new UnauthorizedException('Credenciales inválidas');
      }

      // Ejecutar operaciones de login en una transacción
      const result = await this.prismaService.$transaction(async (prisma) => {
        // Limpiar tokens revocados antes de generar nuevos tokens
        await this.cleanupRevokedTokens(user.id, prisma);

        // Generar nuevos tokens
        const tokens = await this.generateTokens(user, prisma);

        return { tokens };
      });

      const { tokens } = result;

      // Registrar login exitoso
      const location = await this.geolocationService.getLocationFromIP(
        ipAddress || 'unknown',
      );
      const deviceInfo = DeviceInfoHelper.getDeviceInfo(userAgent || 'unknown');

      await this.accessAuditService.createAccessAudit({
        user_id: user.id,
        audit_action: audit_action_enum.LOGIN,
        ip_address: ipAddress || 'unknown',
        user_agent: userAgent || 'unknown',
        location: location,
        device_info: deviceInfo,
        success: true,
      });

      const userResponse = {
        user: {
          id: user.id,
          // name: user.name,
          username: user.username,
          email: user.email,
          branch_office_id: user.branch_office_id,
          allowed_branches: user.allowed_branches,
          roles: user.roles,
        },
        ...tokens,
      };

      return {
        status: HttpStatus.OK,
        message: 'Inicio de sesión exitoso',
        data: userResponse,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (
        error instanceof UsernameNotFoundException ||
        error instanceof UnauthorizedException ||
        error instanceof ResourceNotFoundException
      ) {
        // Estos errores ya fueron auditados arriba
        throw error;
      }

      // Registrar error inesperado en el login
      if (userId) {
        await this.accessAuditService
          .createAccessAudit({
            user_id: userId,
            audit_action: 'LOGIN_ERROR',
            ip_address: ipAddress || 'unknown',
            user_agent: userAgent || 'unknown',
            success: false,
            failure_reason: `Login error: ${error.message}`,
          })
          .catch((auditError) => {
            this.loggerService.error('Failed to audit login error', auditError);
          });
      }

      this.loggerService.error('Error en el inicio de sesión', error);
      throw new BadRequestException('Error en el inicio de sesión');
    }
  }

  async refreshToken(refreshToken: string) {
    try {
      // Verificar el refresh token
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: envs.jwtRefreshSecret || 'your_refresh_secret',
      });

      // Verificar que es un refresh token
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Tipo de token inválido');
      }

      const userId = payload.id;

      // Buscar todos los refresh tokens del usuario que no estén revocados (tabla password_encrypted)
      const storedTokens = await this.prismaService.passwordEncrypted.findMany({
        where: {
          id_usuario: userId,
          revocado: false,
        },
        include: {
          user: {
            include: {
              role: true,
            },
          },
        },
      });

      // Buscar el token que coincida
      let matchedToken: (typeof storedTokens)[0] | null = null;
      for (const storedToken of storedTokens) {
        const isMatch = await bcrypt.compare(refreshToken, storedToken.refresh);
        if (isMatch) {
          matchedToken = storedToken;
          break;
        }
      }

      // Si no existe o está revocado, es inválido
      if (!matchedToken) {
        throw new UnauthorizedException(
          'Token de actualización inválido o revocado',
        );
      }

      // Verificar si ha expirado
      if (new Date() > matchedToken.expires_at) {
        // Marcar como revocado si ha expirado
        await this.prismaService.passwordEncrypted.update({
          where: { id: matchedToken.id },
          data: { revocado: true },
        });
        throw new UnauthorizedException('Token de actualización expirado');
      }

      // Revocar el refresh token usado (one-time use)
      await this.prismaService.passwordEncrypted.update({
        where: { id: matchedToken.id },
        data: { revocado: true },
      });

      // Obtener el usuario completo para generar nuevos tokens
      const user = matchedToken.user;
      const tokens = await this.generateTokens(user);

      // Obtener información del rol
      const role = user.role;

      return {
        status: HttpStatus.OK,
        message: 'Tokens renovados exitosamente',
        data: {
          user: {
            id: user.id_user,
            full_name: user.full_name,
            email: user.email,
            company_id: user.company_id,
            role_id: user.role_id,
            role: role ? {
              id: role.id_role,
              code: role.code_role,
              name: role.name,
            } : null,
          },
          ...tokens,
        },
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.loggerService.error('Error renovando tokens', error);
      throw new UnauthorizedException('Token de actualización inválido');
    }
  }

  async logout(refreshToken: string) {
    try {
      if (!refreshToken) {
        throw new BadRequestException('Token de actualización requerido');
      }

      const storedTokens = await this.authRepository.findRefreshToken(
        this.prismaService,
      );

      // Buscar el token que coincida
      let matchedToken: (typeof storedTokens)[0] | null = null;
      for (const storedToken of storedTokens) {
        const isMatch = await bcrypt.compare(refreshToken, storedToken.refresh);
        if (isMatch) {
          matchedToken = storedToken;
          break;
        }
      }

      if (matchedToken) {
        await this.authRepository.updateRefreshTokenById(
          matchedToken.id,
          this.prismaService,
        );
      }

      return {
        status: HttpStatus.OK,
        message: 'Sesión cerrada exitosamente',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.loggerService.error('Error cerrando sesión', error);
      throw new BadRequestException('Error cerrando sesión');
    }
  }

  private async generateTokens(user: any, prismaClient?: any) {
    const prisma = prismaClient || this.prismaService;

    // Obtener el ID del usuario (puede venir como id o id_user)
    const userId = user.id || user.id_user;
    
    // Obtener el usuario completo desde la base de datos para asegurar que tenemos role_id
    const dbUser = await prisma.user.findUnique({
      where: { id_user: userId },
      include: {
        role: {
          select: {
            id_role: true,
            code_role: true,
            name: true,
          },
        },
      },
    });

    if (!dbUser) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    // Obtener el código del rol
    const roleCode = dbUser.role?.code_role || null;

    // Access Token (corta duración) - Incluye ID y rol
    // Vida corta (minutos) - Se manda en cada request (Authorization: Bearer ...)
    const accessTokenPayload = {
      id: dbUser.id_user,
      role: roleCode, // Incluir el rol en el access token
    };

    const accessToken = await this.jwtService.signAsync(accessTokenPayload, {
      secret: envs.jwtSecret || 'your_jwt_secret_key',
      expiresIn: envs.jwtAccessTokenExpiration, // Configurable desde .env (ej: '15m', '1h')
    });

    // Refresh Token (larga duración) - Solo ID y tipo
    // Vida larga (días/semanas) - Solo se usa en /auth/refresh
    const refreshToken = await this.jwtService.signAsync(
      {
        id: dbUser.id_user,
        type: 'refresh', // Marca que es un refresh token
      },
      {
        secret: envs.jwtRefreshSecret || 'your_refresh_secret',
        expiresIn: envs.jwtRefreshTokenExpiration, // Configurable desde .env (ej: '7d', '30d')
      },
    );

    // Guardar el refresh token hasheado en la base de datos (tabla password_encrypted)
    // Se puede guardar y revocar en BD
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date();
    // Calcular días de expiración desde la variable de entorno
    const refreshExpirationDays = this.parseExpirationToDays(
      envs.jwtRefreshTokenExpiration,
    );
    expiresAt.setDate(expiresAt.getDate() + refreshExpirationDays);

    await this.authRepository.createRefreshToken(
      hashedRefreshToken,
      dbUser.id_user,
      expiresAt,
      prisma,
    );

    // Calcular expiresIn en segundos desde la variable de entorno
    const accessExpiresInSeconds = this.parseExpirationToSeconds(
      envs.jwtAccessTokenExpiration,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: accessExpiresInSeconds,
    };
  }

  /**
   * Parsea una cadena de expiración (ej: '60m', '7d', '24h') a días
   */
  private parseExpirationToDays(expiration: string): number {
    const value = parseInt(expiration, 10);
    const unit = expiration.slice(-1);

    switch (unit) {
      case 'd':
        return value; // días
      case 'h':
        return Math.ceil(value / 24); // horas a días
      case 'm':
        return Math.ceil(value / (24 * 60)); // minutos a días
      case 's':
        return Math.ceil(value / (24 * 60 * 60)); // segundos a días
      default:
        return 7; // default: 7 días
    }
  }

  /**
   * Parsea una cadena de expiración (ej: '60m', '7d', '24h') a segundos
   */
  private parseExpirationToSeconds(expiration: string): number {
    const value = parseInt(expiration, 10);
    const unit = expiration.slice(-1);

    switch (unit) {
      case 'd':
        return value * 24 * 60 * 60; // días a segundos
      case 'h':
        return value * 60 * 60; // horas a segundos
      case 'm':
        return value * 60; // minutos a segundos
      case 's':
        return value; // ya está en segundos
      default:
        return 3600; // default: 1 hora (3600 segundos)
    }
  }

  private async cleanupRevokedTokens(
    userId: string,
    prismaClient?: any,
  ): Promise<void> {
    try {
      const prisma = prismaClient || this.prismaService;
      const now = new Date();

      const deletedTokens =
        await this.authRepository.deleteRefreshTokenByUserId(userId, prisma);

      this.loggerService.log(
        `Limpieza de tokens para usuario ${userId}: ${deletedTokens.count} tokens eliminados`,
      );
    } catch (error) {
      this.loggerService.error(
        `Error limpiando tokens para usuario ${userId}`,
        error,
      );
    }
  }

  async cleanupAllRevokedTokens(): Promise<{ deletedCount: number }> {
    try {
      const now = new Date();

      const deletedTokens = await this.authRepository.deleteRefreshTokens();

      this.loggerService.log(
        `Limpieza global de tokens: ${deletedTokens.count} tokens eliminados`,
      );

      return { deletedCount: deletedTokens.count };
    } catch (error) {
      this.loggerService.error('Error en limpieza global de tokens', error);
      throw new BadRequestException('Error en limpieza de tokens');
    }
  }

  async forgotPassword(email: string): Promise<BaseResponseDto<any>> {
    try {
      const user = await this.authRepository.findUserByEmail(email);

      if (!user) {
        // Por seguridad, siempre devolvemos el mismo mensaje
        return {
          status: HttpStatus.OK,
          message:
            'Si el email existe, recibirás un enlace para restablecer tu contraseña',
          data: null,
          timestamp: new Date().toISOString(),
        };
      }

      await this.authRepository.updatePasswordResetTokenByUserId(user.id);

      // Generar token único
      const resetToken = crypto.randomBytes(32).toString('hex');

      // Token expira en 1 hora
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      await this.authRepository.createPasswordResetToken(
        resetToken,
        user.id,
        expiresAt,
      );

      // Enviar email de forma asíncrona
      this.emailService
        .sendPasswordResetEmail(user.email, user.username, resetToken)
        .catch((error) => {
          this.loggerService.error(
            `Error sending password reset email to ${user.email}`,
            error,
          );
        });

      return {
        status: HttpStatus.OK,
        message:
          'Si el email existe, recibirás un enlace para restablecer tu contraseña',
        data: null,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.loggerService.error('Error en forgot password', error);
      throw new BadRequestException('Error procesando la solicitud');
    }
  }

  async resetPassword(
    token: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<BaseResponseDto<any>> {
    try {
      if (newPassword !== confirmPassword) {
        throw new BadRequestException('Las contraseñas no coinciden');
      }

      const passwordResetToken =
        await this.authRepository.findPasswordResetToken(token);

      if (!passwordResetToken) {
        throw new BadRequestException('Token de restablecimiento inválido');
      }

      if (passwordResetToken.used) {
        throw new BadRequestException('Token de restablecimiento ya utilizado');
      }

      if (new Date() > passwordResetToken.expires_at) {
        throw new BadRequestException('Token de restablecimiento expirado');
      }

      // Verificar que el usuario existe y tiene password_hash
      if (!passwordResetToken.user) {
        throw new BadRequestException(
          'Usuario asociado al token no encontrado',
        );
      }

      if (!passwordResetToken.user.password) {
        throw new BadRequestException(
          'Hash de contraseña del usuario no encontrado',
        );
      }

      // Verificar que la nueva contraseña sea diferente de la actual
      const isSamePassword = await bcrypt.compare(
        newPassword,
        passwordResetToken.user.password,
      );
      if (isSamePassword) {
        throw new BadRequestException(
          'La nueva contraseña debe ser diferente de la actual',
        );
      }

      // Hashear la nueva contraseña
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await this.prismaService.$transaction(async (prisma: PrismaClient) => {
        await this.authRepository.updateUserPassword(
          passwordResetToken.user_id,
          hashedPassword,
          prisma,
        );

        await this.authRepository.updateRefreshTokenByUserId(
          passwordResetToken.user_id,
          prisma,
        );
      });

      return {
        status: HttpStatus.OK,
        message: 'Contraseña restablecida exitosamente',
        data: null,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.loggerService.error('Error en reset password', error);
      throw new BadRequestException('Error restableciendo la contraseña');
    }
  }

  /**
   * Crea el primer SUPERADMIN del sistema.
   * Solo funciona si no existe ningún SUPERADMIN en el sistema.
   */
  async createInitialSuperAdmin(
    email: string,
    username: string,
    password: string,
    branchOfficeId?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<BaseResponseDto<any>> {
    try {
      // Verificar si ya existe un SUPERADMIN
      const existingSuperAdmin = await this.prismaService.users.findFirst({
        where: {
          roles: {
            has: 'SUPERADMIN',
          },
        },
      });

      if (existingSuperAdmin) {
        throw new BadRequestException(
          'Ya existe un SUPERADMIN en el sistema. Use el endpoint de registro normal.',
        );
      }

      // Verificar si el email ya existe
      const existingUser = await this.authRepository.findUserByEmail(email);
      if (existingUser) {
        throw new ResourceAlreadyExistsException(
          'El usuario con este email ya existe',
        );
      }

      // Verificar si el username ya existe
      const existingUsername =
        await this.authRepository.findUserByUsername(username);
      if (existingUsername) {
        throw new ResourceAlreadyExistsException(
          'El usuario con este nombre de usuario ya existe',
        );
      }

      // Si no se proporciona branchOfficeId, usar la primera sucursal disponible
      let targetBranchOfficeId = branchOfficeId;
      if (!targetBranchOfficeId) {
        const firstBranch = await this.prismaService.branch_offices.findFirst({
          where: { is_active: true },
        });

        if (!firstBranch) {
          throw new ResourceNotFoundException(
            'No hay sucursales disponibles. Cree una sucursal primero.',
          );
        }

        targetBranchOfficeId = firstBranch.id;
      } else {
        // Verificar que la sucursal especificada existe
        const branchExists =
          await this.authRepository.findBranchOfficeById(targetBranchOfficeId);
        if (!branchExists) {
          throw new ResourceNotFoundException(
            'La sucursal especificada no existe',
          );
        }
      }

      // Hashear la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear el SUPERADMIN
      const newSuperAdmin = await this.prismaService.users.create({
        data: {
          email,
          username,
          password: hashedPassword,
          branch_office_id: targetBranchOfficeId,
          allowed_branches: [], // SUPERADMIN no necesita restricciones
          status: 'ACTIVE',
          roles: ['SUPERADMIN'],
          is_active: true,
        },
      });

      // Generar tokens para el nuevo SUPERADMIN
      const tokens = await this.generateTokens(newSuperAdmin);

      // Registrar la creación en auditoría
      const location = await this.geolocationService.getLocationFromIP(
        ipAddress || 'unknown',
      );
      const deviceInfo = DeviceInfoHelper.getDeviceInfo(userAgent || 'unknown');

      await this.accessAuditService.createAccessAudit({
        user_id: newSuperAdmin.id,
        audit_action: audit_action_enum.CREATE,
        ip_address: ipAddress || 'unknown',
        user_agent: userAgent || 'unknown',
        location: location,
        device_info: deviceInfo,
        success: true,
      });

      const userResponse = {
        user: {
          id: newSuperAdmin.id,
          username: newSuperAdmin.username,
          email: newSuperAdmin.email,
          branch_office_id: newSuperAdmin.branch_office_id,
          allowed_branches: newSuperAdmin.allowed_branches,
          roles: newSuperAdmin.roles,
        },
        ...tokens,
      };

      return {
        status: HttpStatus.CREATED,
        message: 'SUPERADMIN inicial creado exitosamente',
        data: userResponse,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (
        error instanceof ResourceAlreadyExistsException ||
        error instanceof ResourceNotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      this.loggerService.error('Error creando SUPERADMIN inicial', error);
      throw new BadRequestException('Error creando SUPERADMIN inicial');
    }
  }
}
