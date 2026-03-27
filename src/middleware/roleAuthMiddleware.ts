import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../enums/user-roles.enum';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Middleware para verificar roles específicos
 * @param allowedRoles - Array de roles permitidos
 */
export function requireRoles(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Verificar que el usuario esté autenticado
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Token de autenticación requerido'
        });
      }

      // Obtener el ID del usuario (soporta tanto formato nuevo como legacy)
      const userId = (req.user as any)?.id || (req.user as any)?.sub;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: 'ID de usuario no encontrado en el token'
        });
      }

      // Obtener el código del rol desde el token o desde la base de datos
      let roleCode: string | null = null;
      
      // Si el token tiene el código del rol directamente (formato nuevo)
      if ((req.user as any)?.role) {
        roleCode = (req.user as any).role;
      } else {
        // Si no, obtener role_id del token y buscar el código en la BD
        const userRoleId = (req.user as any)?.role_id;
        
        if (userRoleId) {
          const role = await prisma.role.findUnique({
            where: { id_role: userRoleId },
            select: { code_role: true }
          });
          
          if (role) {
            roleCode = role.code_role;
          }
        } else {
          // Si no hay role_id en el token, obtenerlo desde la BD usando el userId
          const user = await prisma.user.findUnique({
            where: { id_user: userId },
            select: {
              role: {
                select: { code_role: true }
              }
            }
          });
          
          if (user?.role) {
            roleCode = user.role.code_role;
          }
        }
      }

      if (!roleCode) {
        return res.status(401).json({
          success: false,
          error: 'Rol de usuario no encontrado'
        });
      }

      // Verificar si el rol del usuario está en los roles permitidos
      if (!allowedRoles.includes(roleCode)) {
        return res.status(403).json({
          success: false,
          error: 'No tienes permisos para acceder a este endpoint'
        });
      }

      next();
    } catch (error) {
      console.error('Error en middleware de roles:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor'
      });
    }
  };
}

/**
 * Middleware para requerir solo autenticación (sin restricción de roles)
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Token de autenticación requerido'
      });
    }
    next();
  } catch (error) {
    console.error('Error en middleware de autenticación:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor'
    });
  }
}
