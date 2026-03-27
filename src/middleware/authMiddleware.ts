import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, verifyToken, extractTokenFromHeader, JwtPayload } from '../utils/authUtils';
import { AuthService } from '../services/authService';

const authService = new AuthService();

// Extender la interfaz Request para incluir user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload | { id: string; role: string | null; sub?: string };
    }
  }
}

/**
 * Middleware de autenticación JWT
 * Soporta tanto el formato nuevo (id) como el formato legacy (sub)
 */
export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Verificar que existe el header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      console.warn('⚠️  Middleware auth: No se encontró header Authorization');
      res.status(401).json({ 
        success: false, 
        error: 'Token de autenticación requerido. Envía el token en el header: Authorization: Bearer <token>' 
      });
      return;
    }
    
    // Extraer token del header
    let token: string;
    try {
      token = extractTokenFromHeader(authHeader);
    } catch (error: any) {
      console.warn('⚠️  Middleware auth: Error extrayendo token:', error.message);
      res.status(401).json({ 
        success: false, 
        error: error.message || 'Formato de Authorization inválido. Use: Bearer <token>' 
      });
      return;
    }
    
    let userId: string | undefined;
    let userPayload: any;
    
    // Intentar verificar con el formato nuevo (access token)
    try {
      const decoded = verifyAccessToken(token);
      userId = decoded.id;
      
      if (!userId) {
        throw new Error('ID de usuario no encontrado en el access token');
      }
      
      userPayload = {
        id: decoded.id,
        sub: decoded.id, // Compatibilidad con código legacy
        role: decoded.role,
        role_id: undefined, // Se obtendrá de la BD si es necesario
      };
    } catch (error: any) {
      // Si falla, intentar con el formato legacy
      try {
        const decoded = verifyToken(token);
        userId = decoded.sub;
        
        if (!userId) {
          throw new Error('ID de usuario (sub) no encontrado en el token legacy');
        }
        
        userPayload = decoded;
      } catch (legacyError: any) {
        console.warn('⚠️  Middleware auth: Error verificando token:', error?.message || legacyError?.message);
        res.status(401).json({ 
          success: false, 
          error: `Token inválido o expirado: ${error?.message || legacyError?.message || 'Error desconocido'}` 
        });
        return;
      }
    }
    
    if (!userId) {
      res.status(401).json({ 
        success: false, 
        error: 'ID de usuario no encontrado en el token después de la verificación' 
      });
      return;
    }
    
    // Verificar que el usuario existe y está activo
    const isActive = await authService.verifyUserExists(userId);
    
    if (!isActive) {
      res.status(401).json({ 
        success: false, 
        error: 'Usuario inactivo o no encontrado' 
      });
      return;
    }
    
    // Agregar datos del usuario a la request
    req.user = userPayload;
    next();
      
  } catch (error: any) {
    console.error('❌ Error en authMiddleware:', error.message);
    res.status(401).json({ 
      success: false, 
      error: error.message || 'Token inválido o expirado' 
    });
  }
}

/**
 * Middleware opcional de autenticación (no falla si no hay token)
 */
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      // No hay token, continuar sin usuario
      next();
      return;
    }
    
    // Intentar extraer y verificar token
    const token = extractTokenFromHeader(authHeader);
    let userId: string | undefined;
    let userPayload: any;
    
    // Intentar verificar con el formato nuevo (access token)
    try {
      const decoded = verifyAccessToken(token);
      userId = decoded.id;
      userPayload = {
        id: decoded.id,
        sub: decoded.id, // Compatibilidad con código legacy
        role: decoded.role,
      };
    } catch (error) {
      // Si falla, intentar con el formato legacy
      try {
        const decoded = verifyToken(token);
        userId = decoded.sub;
        userPayload = decoded;
      } catch (legacyError) {
        // Error con el token, continuar sin usuario
        next();
        return;
      }
    }
    
    if (userId) {
      // Verificar que el usuario existe y está activo
      authService.verifyUserExists(userId)
        .then(isActive => {
          if (isActive) {
            req.user = userPayload;
          }
          next();
        })
        .catch(() => {
          // Error verificando usuario, continuar sin usuario
          next();
        });
    } else {
      next();
    }
      
  } catch (error) {
    // Error con el token, continuar sin usuario
    next();
  }
}

/**
 * Middleware para verificar roles específicos
 */
export function requireRole(requiredRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Token de autenticación requerido' 
      });
    }
    
    // Aquí podrías verificar el rol del usuario contra los roles requeridos
    // Por ahora, solo verificamos que el usuario esté autenticado
    next();
  };
}

/**
 * Middleware para verificar que el usuario pertenece a una compañía específica
 */
export function requireCompany(companyId: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Token de autenticación requerido' 
      });
    }
    
    if (req.user.company_id !== companyId) {
      return res.status(403).json({ 
        success: false, 
        error: 'No tienes acceso a esta compañía' 
      });
    }
    
    next();
  };
}