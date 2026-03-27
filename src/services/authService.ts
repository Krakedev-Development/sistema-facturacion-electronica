import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { 
  hashPassword, 
  verifyPassword, 
  generateToken, 
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  LoginCredentials, 
  UserAuthData,
  validateLoginCredentials,
  generateTemporaryPassword
} from '../utils/authUtils';

const prisma = new PrismaClient();

export class AuthService {
  
  /**
   * Genera hash de contraseña (método público para uso en transacciones)
   */
  async hashPassword(password: string): Promise<string> {
    return await hashPassword(password);
  }
  
  /**
   * Autentica un usuario y genera accessToken y refreshToken
   */
  async login(credentials: LoginCredentials): Promise<{ 
    accessToken: string; 
    refreshToken: string; 
    expiresIn: number;
    user: UserAuthData 
  }> {
    // Validar formato de credenciales
    const validation = validateLoginCredentials(credentials);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Buscar usuario activo con su rol
    const user = await prisma.user.findFirst({
      where: { 
        email: { equals: credentials.email, mode: 'insensitive' },
        is_active: true 
      },
      select: {
        id_user: true,
        email: true,
        password_hash: true,
        company_id: true,
        role_id: true,
        identification: true,
        full_name: true,
        is_active: true,
        last_login: true,
        role: {
          select: {
            code_role: true,
          }
        }
      }
    });

    if (!user) {
      throw new Error('Credenciales inválidas o usuario inactivo');
    }

    // Verificar contraseña
    const isPasswordValid = await verifyPassword(credentials.password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Credenciales inválidas');
    }

    // Obtener código del rol
    const roleCode = user.role?.code_role || null;

    // Generar tokens
    const accessToken = generateAccessToken(user.id_user, roleCode);
    const refreshToken = generateRefreshToken(user.id_user);

    // Calcular expiración del refresh token
    const refreshTokenExpiration = process.env.JWT_REFRESH_TOKEN_EXPIRATION || '7d';
    const refreshExpirationDays = this.parseExpirationToDays(refreshTokenExpiration);
    
    // Validar que el valor sea positivo
    if (refreshExpirationDays <= 0) {
      throw new Error('Tiempo de expiración del refresh token inválido');
    }
    
    // Calcular fecha de expiración (asegurarse de que sea en el futuro)
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + refreshExpirationDays);
    
    // Validar que la fecha de expiración sea en el futuro
    if (expiresAt <= now) {
      throw new Error('La fecha de expiración debe ser en el futuro');
    }

    // Guardar refresh token hasheado en la base de datos (tabla password_encrypted)
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    
    await prisma.$transaction(async (tx) => {
      // Actualizar último login
      await tx.user.update({
        where: { id_user: user.id_user },
        data: { last_login: new Date() }
      });

      // Eliminar todos los refresh tokens anteriores del usuario (activos, revocados y expirados)
      // Esto evita acumulación de datos en la base de datos
      const currentTime = new Date();
      await tx.passwordEncrypted.deleteMany({
        where: {
          id_usuario: user.id_user,
          OR: [
            { revocado: true }, // Eliminar tokens revocados
            { revocado: false }, // Eliminar tokens activos anteriores
            { expires_at: { lt: currentTime } } // Eliminar tokens expirados
          ]
        }
      });

      // Guardar nuevo refresh token con valores explícitos
      const newToken = await tx.passwordEncrypted.create({
        data: {
          refresh: hashedRefreshToken,
          id_usuario: user.id_user,
          expires_at: expiresAt, // Usa JWT_REFRESH_TOKEN_EXPIRATION de las variables de entorno
          revocado: false, // El nuevo token debe estar en FALSE
        }
      });
      
      // Verificar que se creó correctamente
      if (!newToken || newToken.revocado !== false) {
        throw new Error('Error al crear el refresh token: se creó con revocado=true');
      }
    });

    // Calcular expiresIn en segundos
    const accessExpiresInSeconds = this.parseExpirationToSeconds(
      process.env.JWT_ACCESS_TOKEN_EXPIRATION || process.env.JWT_EXPIRES_IN || '15m'
    );

    // Preparar datos del usuario para respuesta
    const userData: UserAuthData = {
      id_user: user.id_user,
      email: user.email,
      company_id: user.company_id || undefined,
      role_id: user.role_id,
      code_role: roleCode,
      identification: user.identification || undefined,
      full_name: user.full_name,
      is_active: user.is_active
    };

    return { 
      accessToken, 
      refreshToken, 
      expiresIn: accessExpiresInSeconds,
      user: userData 
    };
  }

  /**
   * Cierra sesión revocando el refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    if (!refreshToken) {
      throw new Error('Refresh token es obligatorio');
    }

    // Buscar todos los refresh tokens no revocados
    const storedTokens = await prisma.passwordEncrypted.findMany({
      where: {
        revocado: false,
      }
    });

    // Buscar el token que coincida
    let matchedToken = null;
    for (const storedToken of storedTokens) {
      const isMatch = await bcrypt.compare(refreshToken, storedToken.refresh);
      if (isMatch) {
        matchedToken = storedToken;
        break;
      }
    }

    // Si se encuentra el token, revocarlo (marcar como revocado)
    if (matchedToken) {
      await prisma.passwordEncrypted.update({
        where: { id: matchedToken.id },
        data: { revocado: true }
      });
    }
    // Si no se encuentra, no hacemos nada (puede que ya esté revocado o expirado)
  }

  /**
   * Renueva el access token usando un refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<{ 
    accessToken: string; 
    refreshToken: string; 
    expiresIn: number;
    user: UserAuthData 
  }> {
    // Verificar el refresh token
    const payload = verifyRefreshToken(refreshToken);
    const userId = payload.id;

    // Buscar el refresh token en la base de datos
    const storedTokens = await prisma.passwordEncrypted.findMany({
      where: {
        id_usuario: userId,
        revocado: false,
      },
      include: {
        user: {
          include: {
            role: {
              select: {
                code_role: true,
              }
            }
          }
        }
      }
    });

    // Buscar el token que coincida
    let matchedToken = null;
    for (const storedToken of storedTokens) {
      const isMatch = await bcrypt.compare(refreshToken, storedToken.refresh);
      if (isMatch) {
        matchedToken = storedToken;
        break;
      }
    }

    if (!matchedToken) {
      throw new Error('Refresh token inválido o revocado');
    }

    // Verificar si ha expirado
    if (new Date() > matchedToken.expires_at) {
      // Marcar como revocado
      await prisma.passwordEncrypted.update({
        where: { id: matchedToken.id },
        data: { revocado: true }
      });
      throw new Error('Refresh token expirado');
    }

    const user = matchedToken.user;
    const roleCode = user.role?.code_role || null;

    // Generar nuevos tokens
    const newAccessToken = generateAccessToken(user.id_user, roleCode);
    const newRefreshToken = generateRefreshToken(user.id_user);

    // Calcular expiración del nuevo refresh token
    const refreshTokenExpiration = process.env.JWT_REFRESH_TOKEN_EXPIRATION || '7d';
    const refreshExpirationDays = this.parseExpirationToDays(refreshTokenExpiration);
    
    // Validar que el valor sea positivo
    if (refreshExpirationDays <= 0) {
      throw new Error('Tiempo de expiración del refresh token inválido');
    }
    
    // Calcular fecha de expiración (asegurarse de que sea en el futuro)
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + refreshExpirationDays);
    
    // Validar que la fecha de expiración sea en el futuro
    if (expiresAt <= now) {
      throw new Error('La fecha de expiración debe ser en el futuro');
    }

    // Guardar nuevo refresh token y revocar el anterior
    const hashedNewRefreshToken = await bcrypt.hash(newRefreshToken, 10);

    await prisma.$transaction(async (tx) => {
      // Revocar el refresh token usado (one-time use)
      await tx.passwordEncrypted.update({
        where: { id: matchedToken.id },
        data: { revocado: true }
      });

      // Guardar nuevo refresh token con valores explícitos
      const newToken = await tx.passwordEncrypted.create({
        data: {
          refresh: hashedNewRefreshToken,
          id_usuario: user.id_user,
          expires_at: expiresAt,
          revocado: false, // Explícitamente false
        }
      });
      
      // Verificar que se creó correctamente
      if (!newToken || newToken.revocado !== false) {
        throw new Error('Error al crear el refresh token: se creó con revocado=true');
      }
    });

    // Calcular expiresIn en segundos
    const accessExpiresInSeconds = this.parseExpirationToSeconds(
      process.env.JWT_ACCESS_TOKEN_EXPIRATION || process.env.JWT_EXPIRES_IN || '15m'
    );

    const userData: UserAuthData = {
      id_user: user.id_user,
      email: user.email,
      company_id: user.company_id || undefined,
      role_id: user.role_id,
      code_role: roleCode,
      identification: user.identification || undefined,
      full_name: user.full_name,
      is_active: user.is_active
    };

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: accessExpiresInSeconds,
      user: userData
    };
  }

  /**
   * Parsea una cadena de expiración (ej: '60m', '7d', '24h') a días
   */
  private parseExpirationToDays(expiration: string): number {
    if (!expiration || expiration.trim().length === 0) {
      return 7; // Default: 7 días
    }
    
    const trimmed = expiration.trim();
    const value = parseInt(trimmed.slice(0, -1), 10);
    const unit = trimmed.slice(-1).toLowerCase();

    if (isNaN(value) || value <= 0) {
      console.warn(`Valor de expiración inválido: ${expiration}, usando 7 días por defecto`);
      return 7;
    }

    switch (unit) {
      case 'd':
        return value;
      case 'h':
        return Math.ceil(value / 24);
      case 'm':
        return Math.ceil(value / (24 * 60));
      case 's':
        return Math.ceil(value / (24 * 60 * 60));
      default:
        console.warn(`Unidad de expiración desconocida: ${unit}, usando 7 días por defecto`);
        return 7;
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
        return value * 24 * 60 * 60;
      case 'h':
        return value * 60 * 60;
      case 'm':
        return value * 60;
      case 's':
        return value;
      default:
        return 900; // 15 minutos por defecto
    }
  }

  /**
   * Crea un nuevo usuario con contraseña hasheada
   */
  async createUser(userData: {
    company_id: string;
    role_id: string;
    full_name: string;
    email: string;
    identification?: string;
    phone_number?: string;
    password?: string;
  }): Promise<UserAuthData> {
    
    // Verificar que el email no exista
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email }
    });

    if (existingUser) {
      throw new Error('Ya existe un usuario con ese email');
    }

    // Generar contraseña temporal si no se proporciona
    const password = userData.password || generateTemporaryPassword(userData.identification || 'temp123');
    
    // Hash de la contraseña
    const passwordHash = await hashPassword(password);

    // Crear usuario
    const newUser = await prisma.user.create({
      data: {
        company_id: userData.company_id,
        role_id: userData.role_id,
        full_name: userData.full_name,
        email: userData.email,
        identification: userData.identification,
        phone_number: userData.phone_number,
        password_hash: passwordHash,
        is_active: true
      },
      select: {
        id_user: true,
        email: true,
        company_id: true,
        role_id: true,
        identification: true,
        full_name: true,
        is_active: true
      }
    });

    return {
      id_user: newUser.id_user,
      email: newUser.email,
      company_id: newUser.company_id,
      role_id: newUser.role_id,
      identification: newUser.identification || undefined,
      full_name: newUser.full_name,
      is_active: newUser.is_active
    };
  }

  /**
   * Cambia la contraseña de un usuario
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    // Buscar usuario
    const user = await prisma.user.findUnique({
      where: { id_user: userId },
      select: { password_hash: true, is_active: true }
    });

    if (!user || !user.is_active) {
      throw new Error('Usuario no encontrado o inactivo');
    }

    // Verificar contraseña actual
    const isCurrentPasswordValid = await verifyPassword(currentPassword, user.password_hash);
    if (!isCurrentPasswordValid) {
      throw new Error('Contraseña actual incorrecta');
    }

    // Validar nueva contraseña
    if (!newPassword || newPassword.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres');
    }

    // Hash de la nueva contraseña
    const newPasswordHash = await hashPassword(newPassword);

    // Actualizar contraseña
    await prisma.user.update({
      where: { id_user: userId },
      data: { password_hash: newPasswordHash }
    });
  }

  /**
   * Obtiene información del usuario por ID
   */
  async getUserById(userId: string): Promise<UserAuthData | null> {
    const user = await prisma.user.findUnique({
      where: { id_user: userId },
      select: {
        id_user: true,
        email: true,
        company_id: true,
        role_id: true,
        identification: true,
        full_name: true,
        is_active: true
      }
    });

    if (!user) {
      return null;
    }

    return {
      id_user: user.id_user,
      email: user.email,
      company_id: user.company_id,
      role_id: user.role_id,
      identification: user.identification || undefined,
      full_name: user.full_name,
      is_active: user.is_active
    };
  }

  /**
   * Verifica si un usuario existe y está activo
   */
  async verifyUserExists(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id_user: userId },
      select: { is_active: true }
    });

    return user?.is_active || false;
  }

  /**
   * Crea un nuevo usuario con rol ADMINISTRADOR
   * Siempre asigna el rol ADMIN independientemente del input
   */
  async createAdminUser(userData: {
    company_id?: string;
    full_name: string;
    email: string;
    password: string;
    identification?: string;
    phone_number?: string;
  }): Promise<UserAuthData> {
    // Obtener el rol de ADMINISTRADOR desde la base de datos
    const adminRole = await prisma.role.findUnique({
      where: { code_role: 'ADMIN' }
    });

    if (!adminRole) {
      throw new Error('Rol de ADMINISTRADOR no encontrado en la base de datos');
    }

    // company_id puede ser null para administradores globales
    const finalCompanyId = userData.company_id ?? null;

    // Verificar que el email no exista
    const existingUser = await prisma.user.findUnique({
      where: { email: userData.email }
    });

    if (existingUser) {
      throw new Error('Ya existe un usuario con ese email');
    }

    // Hash de la contraseña
    const passwordHash = await hashPassword(userData.password);

    // Crear usuario y registro admin en una transacción atómica
    const result = await prisma.$transaction(async (tx) => {
      const userCreateData: any = {
        role_id: adminRole.id_role, // Siempre usar el rol ADMIN
        full_name: userData.full_name,
        email: userData.email,
        identification: userData.identification,
        phone_number: userData.phone_number,
        password_hash: passwordHash,
        is_active: true
      };
      if (finalCompanyId) {
        userCreateData.company_id = finalCompanyId;
      }

      const createdUser = await tx.user.create({
        data: userCreateData,
        select: {
          id_user: true,
          email: true,
          company_id: true,
          role_id: true,
          identification: true,
          full_name: true,
          is_active: true
        }
      });

      // Crear registro en tabla admins
      await (tx as any).admin.create({
        data: {
          user_id: createdUser.id_user,
          full_name: createdUser.full_name,
          email: createdUser.email,
          identification: createdUser.identification ?? undefined
        }
      });

      return createdUser;
    });

    return {
      id_user: result.id_user,
      email: result.email,
      company_id: result.company_id,
      role_id: result.role_id,
      identification: result.identification || undefined,
      full_name: result.full_name,
      is_active: result.is_active
    };
  }
}
