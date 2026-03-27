import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { LoginCredentials } from '../utils/authUtils';

const authService = new AuthService();

export class AuthController {
  
  /**
   * POST /api/auth/token
   * Autentica un usuario y devuelve accessToken y refreshToken
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        res.status(400).json({ 
          success: false, 
          error: 'Email y contraseña son obligatorios' 
        });
        return;
      }

      const credentials: LoginCredentials = { email, password };
      
      const result = await authService.login(credentials);
      
      res.json({
        code: "200",
        success: true,
        message: 'Autenticación exitosa',
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
          user: {
            id_user: result.user.id_user,
            full_name: result.user.full_name,
            email: result.user.email,
            company_id: result.user.company_id,
            role_id: result.user.role_id,
            code_role: result.user.code_role,
            identification: result.user.identification,
            is_active: result.user.is_active
          }
        }
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.login:', error);
      
      let statusCode = 500;
      if (error.message.includes('Credenciales inválidas') || 
          error.message.includes('usuario inactivo')) {
        statusCode = 401;
      } else if (error.message.includes('obligatorios') || 
                 error.message.includes('Formato')) {
        statusCode = 400;
      }
      
      res.status(statusCode).json({ 
        success: false, 
        error: error.message || 'Error al iniciar sesión' 
      });
    }
  }

  /**
   * POST /api/auth/refresh
   * Renueva el access token usando un refresh token
   */
  async refresh(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        res.status(400).json({ 
          success: false, 
          error: 'Refresh token es obligatorio' 
        });
        return;
      }

      const result = await authService.refreshAccessToken(refreshToken);
      
      res.json({
        code: "200",
        success: true,
        message: 'Tokens renovados exitosamente',
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
          user: {
            id_user: result.user.id_user,
            full_name: result.user.full_name,
            email: result.user.email,
            company_id: result.user.company_id,
            role_id: result.user.role_id,
            code_role: result.user.code_role,
            identification: result.user.identification,
            is_active: result.user.is_active
          }
        }
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.refresh:', error);
      
      let statusCode = 401;
      if (error.message.includes('obligatorio')) {
        statusCode = 400;
      }
      
      res.status(statusCode).json({ 
        success: false, 
        error: error.message || 'Error al renovar tokens' 
      });
    }
  }

  /**
   * POST /api/auth/change-password
   * Cambia la contraseña del usuario autenticado
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;
      // Soporta tanto el formato nuevo (id) como legacy (sub)
      const userId = (req.user as any)?.id || (req.user as any)?.sub;
      
      if (!userId) {
        res.status(401).json({ 
          success: false, 
          error: 'Token de autenticación requerido' 
        });
        return;
      }
      
      if (!currentPassword || !newPassword) {
        res.status(400).json({ 
          success: false, 
          error: 'Contraseña actual y nueva contraseña son obligatorias' 
        });
        return;
      }
      
      await authService.changePassword(userId, currentPassword, newPassword);
      
      res.json({
        code: "200",
        success: true,
        message: 'Contraseña cambiada exitosamente'
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.changePassword:', error);
      
      let statusCode = 500;
      if (error.message.includes('incorrecta') || 
          error.message.includes('no encontrado')) {
        statusCode = 400;
      }
      
      res.status(statusCode).json({ 
        success: false, 
        error: error.message || 'Error al cambiar contraseña' 
      });
    }
  }

  /**
   * GET /api/auth/me
   * Obtiene información del usuario autenticado
   */
  async getMe(req: Request, res: Response): Promise<void> {
    try {
      // Soporta tanto el formato nuevo (id) como legacy (sub)
      const userId = (req.user as any)?.id || (req.user as any)?.sub;
      
      if (!userId) {
        res.status(401).json({ 
          success: false, 
          error: 'Token de autenticación requerido' 
        });
        return;
      }
      
      const user = await authService.getUserById(userId);
      
      if (!user) {
        res.status(404).json({ 
          success: false, 
          error: 'Usuario no encontrado' 
        });
        return;
      }
      
      res.json({
        code: "200",
        success: true,
        message: 'Información del usuario obtenida exitosamente',
        data: {
          user: {
            id_user: user.id_user,
            full_name: user.full_name,
            email: user.email,
            company_id: user.company_id,
            role_id: user.role_id,
            identification: user.identification,
            is_active: user.is_active
          }
        }
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.getMe:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message || 'Error al obtener información del usuario' 
      });
    }
  }

  /**
   * POST /api/auth/logout
   * Cierra sesión revocando el refresh token
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        res.status(400).json({ 
          success: false, 
          error: 'Refresh token es obligatorio' 
        });
        return;
      }

      await authService.logout(refreshToken);
      
      res.json({
        code: "200",
        success: true,
        message: 'Sesión cerrada exitosamente'
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.logout:', error);
      
      res.status(500).json({ 
        success: false, 
        error: error.message || 'Error al cerrar sesión' 
      });
    }
  }

  /**
   * POST /api/auth/create-admin
   * Crea un nuevo usuario con rol de ADMINISTRADOR
   */
  async createAdminUser(req: Request, res: Response): Promise<void> {
    try {
      const { company_id, full_name, email, password, identification, phone_number } = req.body;
      
      if (!full_name || !email || !password) {
        res.status(400).json({ 
          success: false, 
          error: 'full_name, email y password son obligatorios' 
        });
        return;
      }

      const userData = {
        company_id: company_id || undefined,
        full_name,
        email,
        password,
        identification,
        phone_number
      };

      const newUser = await authService.createAdminUser(userData);
      
      res.status(201).json({
        code: "201",
        success: true,
        message: 'Usuario administrador creado exitosamente',
        data: {
          user: {
            id_user: newUser.id_user,
            full_name: newUser.full_name,
            email: newUser.email,
            company_id: newUser.company_id,
            role_id: newUser.role_id,
            identification: newUser.identification,
            is_active: newUser.is_active
          }
        }
      });
      
    } catch (error: any) {
      console.error('❌ Error en AuthController.createAdminUser:', error);
      
      let statusCode = 500;
      if (error.message.includes('Ya existe un usuario') || 
          error.message.includes('obligatorios')) {
        statusCode = 400;
      } else if (error.message.includes('no encontrado')) {
        statusCode = 404;
      }
      
      res.status(statusCode).json({ 
        success: false, 
        error: error.message || 'Error al crear usuario administrador' 
      });
    }
  }

}

export function setupAuthRoutes(app: any): void {
  const controller = new AuthController();
  
  // Rutas públicas
  app.post('/api/auth/token', (req: Request, res: Response) => controller.login(req, res));
  app.post('/api/auth/refresh', (req: Request, res: Response) => controller.refresh(req, res));
  app.post('/api/auth/logout', (req: Request, res: Response) => controller.logout(req, res));
  app.post('/api/auth/create-admin', (req: Request, res: Response) => controller.createAdminUser(req, res));
  
  // Rutas protegidas (requieren autenticación)
  app.post('/api/auth/change-password', (req: Request, res: Response) => controller.changePassword(req, res));
  app.get('/api/auth/me', (req: Request, res: Response) => controller.getMe(req, res));
}


