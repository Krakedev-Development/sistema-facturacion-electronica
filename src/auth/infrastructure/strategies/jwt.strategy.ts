import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaClient } from '@prisma/client';
import { CurrentUser } from '../controllers/interface/current-user.interfaces';

/**
 * JwtStrategy - Estrategia de autenticación JWT con validación de base de datos
 *
 * Esta estrategia:
 * 1. Valida el token JWT
 * 2. Extrae solo el ID del usuario del token
 * 3. Consulta la base de datos para obtener los datos reales y actualizados del usuario
 * 4. Previene ataques de manipulación del payload del token
 *
 * SEGURIDAD: Los roles, branch_office_id y allowed_branches SIEMPRE vienen de la BD,
 * no del token, evitando que un atacante pueda elevar privilegios modificando el token.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private prisma = new PrismaClient();
  
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your_jwt_secret_key',
    });
  }

  /**
   * Método validate - Se ejecuta automáticamente después de validar el token
   *
   * @param payload - Payload del token JWT (solo debe contener el ID del usuario)
   * @returns CurrentUser - Objeto con los datos reales del usuario desde la BD
   * @throws UnauthorizedException - Si el usuario no existe o está inactivo
   */
  async validate(payload: any): Promise<CurrentUser> {
    // El payload solo debe contener el ID del usuario y el tipo de token
    const userId = payload.id || payload.sub;

    if (!userId) {
      throw new UnauthorizedException(
        'Token inválido: ID de usuario no encontrado',
      );
    }

    // Consultar la base de datos para obtener los datos REALES del usuario
    const user = await this.prisma.user.findUnique({
      where: {
        id_user: userId,
        is_active: true, // Solo usuarios activos
      },
      select: {
        id_user: true,
        role_id: true,
        company_id: true,
        full_name: true,
        email: true,
        identification: true,
        is_active: true,
      },
    });

    // Si el usuario no existe o está inactivo, rechazar
    if (!user) {
      throw new UnauthorizedException(
        'Usuario no encontrado o inactivo. Por favor, inicie sesión nuevamente.',
      );
    }

    // Retornar el objeto CurrentUser con los datos REALES de la BD
    // Este objeto será inyectado en request.user por Passport
    return {
      id: user.id_user,
      roles: [user.role_id], // Convertir role_id a array
      company_id: user.company_id,
      full_name: user.full_name,
      email: user.email,
      identification: user.identification,
      is_active: user.is_active,
      iat: payload.iat,
      exp: payload.exp,
    };
  }
}
