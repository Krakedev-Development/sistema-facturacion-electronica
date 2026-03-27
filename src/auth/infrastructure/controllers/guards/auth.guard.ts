import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard as PassportAuthGuard } from '@nestjs/passport';

/**
 * AuthGuard - Guard de autenticación basado en Passport JWT Strategy
 *
 * Este guard ahora delega la validación a la JwtStrategy, que:
 * 1. Valida el token JWT
 * 2. Extrae el ID del usuario
 * 3. Consulta la base de datos para obtener datos reales
 * 4. Inyecta el usuario actualizado en request.user
 *
 * SEGURIDAD: Ya no confiamos en el payload del token directamente.
 * Todos los datos (roles, branch_office_id, allowed_branches) vienen de la BD.
 */
@Injectable()
export class AuthGuard extends PassportAuthGuard('jwt') {
  /**
   * Método canActivate - Ejecuta la estrategia JWT de Passport
   *
   * Passport automáticamente:
   * - Extrae el token del header Authorization
   * - Valida la firma del token
   * - Llama al método validate() de JwtStrategy
   * - Inyecta el resultado en request.user
   *
   * @param context - Contexto de ejecución de NestJS
   * @returns Promise<boolean> - true si la autenticación es exitosa
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Delegar a la estrategia JWT de Passport
    const canActivate = await super.canActivate(context);

    if (!canActivate) {
      return false;
    }

    // Passport ya ha inyectado el usuario en request.user
    // El usuario viene de la BD con datos actualizados y seguros
    return true;
  }
}
