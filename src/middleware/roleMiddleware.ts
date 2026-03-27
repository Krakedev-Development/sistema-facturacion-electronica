/**
 * Middleware para verificar roles basado en decoradores
 * @param controller - Instancia del controlador
 * @param methodName - Nombre del método
 */
export function createRoleMiddleware(controller: any, methodName: string) {
  return (req: any, res: any, next: any) => {
    try {
      // Obtener roles requeridos del decorador
      const requiredRoles = controller.constructor._roles?.[methodName];
      
      if (!requiredRoles) {
        // Si no hay roles especificados, permitir acceso
        return next();
      }

      // Si solo requiere autenticación (sin roles específicos)
      if (requiredRoles.includes('authenticated')) {
        return next();
      }

      // Obtener rol del usuario desde el token JWT
      const userRole = req.user?.role_id;
      
      if (!userRole) {
        return res.status(401).json({
          success: false,
          error: 'Token de autenticación requerido'
        });
      }

      // Verificar si el rol del usuario está en los roles permitidos
      if (!requiredRoles.includes(userRole)) {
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

