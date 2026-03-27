import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

/**
 * Controlador de Roles
 * Maneja los endpoints de la API de gestión de roles
 */
export class RoleController {
  private prisma = new PrismaClient();

  /**
   * POST /api/roles
   * Crear un nuevo rol
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      console.log('\n🎯 Nueva solicitud de creación de rol');
      console.log('📋 Datos del request:', JSON.stringify(req.body, null, 2));

      const { name, code_role, description } = req.body;

      // Validaciones
      if (!name || !code_role) {
        res.status(400).json({
          success: false,
          error: 'name y code_role son obligatorios'
        });
        return;
      }

      // Verificar que el rol no exista
      const existingRole = await this.prisma.role.findFirst({
        where: {
          OR: [
            { name: name },
            { code_role: code_role }
          ]
        }
      });

      if (existingRole) {
        res.status(409).json({
          success: false,
          error: `Ya existe un rol con el nombre "${name}" o código "${code_role}"`
        });
        return;
      }

      // Crear el rol
      const role = await this.prisma.role.create({
        data: {
          name,
          code_role,
          description: description || null,
          is_active: true
        }
      });

      console.log(`✅ Rol creado exitosamente: ${role.id_role}`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Rol creado exitosamente',
        data: {
          id_role: role.id_role,
          name: role.name,
          code_role: role.code_role,
          description: role.description,
          is_active: role.is_active,
          created_at: role.created_at
        }
      });

    } catch (error: any) {
      console.error('❌ Error en RoleController.create:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear rol',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }


  /**
   * GET /api/roles/:id
   * Obtener un rol por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando rol con ID: ${id}`);

      const role = await this.prisma.role.findUnique({
        where: { id_role: id },
        select: {
          id_role: true,
          name: true,
          code_role: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true
        }
      });

      if (!role) {
        res.status(404).json({
          success: false,
          error: 'Rol no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: role
      });

    } catch (error: any) {
      console.error('❌ Error en RoleController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/roles/:id
   * Actualizar un rol
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, code_role, description, is_active } = req.body;

      // Verificar que el rol existe
      const existingRole = await this.prisma.role.findUnique({
        where: { id_role: id }
      });

      if (!existingRole) {
        res.status(404).json({
          success: false,
          error: 'Rol no encontrado'
        });
        return;
      }

      // Verificar duplicados si se cambian name o code_role
      if (name || code_role) {
        const duplicateRole = await this.prisma.role.findFirst({
          where: {
            id_role: { not: id },
            OR: [
              ...(name ? [{ name: name }] : []),
              ...(code_role ? [{ code_role: code_role }] : [])
            ]
          }
        });

        if (duplicateRole) {
          res.status(409).json({
            success: false,
            error: 'Ya existe otro rol con ese nombre o código'
          });
          return;
        }
      }

      // Actualizar el rol
      const updatedRole = await this.prisma.role.update({
        where: { id_role: id },
        data: {
          ...(name && { name }),
          ...(code_role && { code_role }),
          ...(description !== undefined && { description }),
          ...(is_active !== undefined && { is_active })
        }
      });

      console.log(`✅ Rol actualizado: ${updatedRole.id_role}`);

      res.json({
        code: "200",
        success: true,
        message: 'Rol actualizado exitosamente',
        data: {
          id_role: updatedRole.id_role,
          name: updatedRole.name,
          code_role: updatedRole.code_role,
          description: updatedRole.description,
          is_active: updatedRole.is_active,
          updated_at: updatedRole.updated_at
        }
      });

    } catch (error: any) {
      console.error('❌ Error en RoleController.update:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar rol'
      });
    }
  }

  /**
   * DELETE /api/roles/:id
   * Desactivar un rol (soft delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Verificar que el rol existe
      const existingRole = await this.prisma.role.findUnique({
        where: { id_role: id }
      });

      if (!existingRole) {
        res.status(404).json({
          success: false,
          error: 'Rol no encontrado'
        });
        return;
      }

      // Verificar si el rol está siendo usado por usuarios
      const usersWithRole = await this.prisma.user.count({
        where: { role_id: id }
      });

      if (usersWithRole > 0) {
        res.status(409).json({
          success: false,
          error: `No se puede eliminar el rol porque está asignado a ${usersWithRole} usuario(s). Primero desasigna el rol de los usuarios.`
        });
        return;
      }

      // Desactivar el rol (soft delete)
      const deletedRole = await this.prisma.role.update({
        where: { id_role: id },
        data: { is_active: false }
      });

      console.log(`✅ Rol desactivado: ${deletedRole.id_role}`);

      res.json({
        code: "200",
        success: true,
        message: 'Rol desactivado exitosamente'
      });

    } catch (error: any) {
      console.error('❌ Error en RoleController.delete:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar rol'
      });
    }
  }

  /**
   * GET /api/roles/active
   * Listar solo roles activos (para dropdowns)
   */
  async getActive(req: Request, res: Response): Promise<void> {
    try {
      const roles = await this.prisma.role.findMany({
        where: { is_active: true },
        select: {
          id_role: true,
          name: true,
          code_role: true,
          description: true
        },
        orderBy: { name: 'asc' }
      });

      res.json({
        code: "200",
        success: true,
        data: roles
      });

    } catch (error: any) {
      console.error('❌ Error en RoleController.getActive:', error);

      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * GET /health
   * Health check del servicio de roles
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de roles operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        create: 'POST /api/roles',
        getById: 'GET /api/roles/:id',
        update: 'PUT /api/roles/:id',
        delete: 'DELETE /api/roles/:id',
        getActive: 'GET /api/roles/active'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupRoleRoutes(router: any): void {
  const controller = new RoleController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/roles/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));
  router.get('/api/roles/active', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.getActive(req, res));
  
  // Rutas de roles
  router.post('/api/roles', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.create(req, res));
  router.get('/api/roles/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.getById(req, res));
  router.put('/api/roles/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/roles/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.delete(req, res));
}
