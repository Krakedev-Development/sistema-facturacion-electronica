import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

export class EnvironmentController {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * GET /api/environments/:id
   * Obtener un environment por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando environment con ID: ${id}`);

      const environment = await this.prisma.environment.findUnique({
        where: { id_environment: id },
        select: {
          id_environment: true,
          code: true,
          name: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          _count: {
            select: {
              companies: true
            }
          }
        }
      });

      if (!environment) {
        res.status(404).json({
          success: false,
          error: 'Environment no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: {
          ...environment,
          companies_count: environment._count.companies
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EnvironmentController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/environments
   * Obtener todos los environments activos
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 Obteniendo todos los environments activos...');

      const environments = await this.prisma.environment.findMany({
        where: { is_active: true },
        select: {
          id_environment: true,
          code: true,
          name: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          _count: {
            select: {
              companies: true
            }
          }
        },
        orderBy: { code: 'asc' }
      });

      res.json({
        code: "200",
        success: true,
        data: environments.map(env => ({
          ...env,
          companies_count: env._count.companies
        }))
      });

    } catch (error: any) {
      console.error('❌ Error en EnvironmentController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/environments/:id
   * Actualizar un environment
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, description, is_active } = req.body;

      console.log(`🔄 Actualizando environment con ID: ${id}`);
      console.log('📝 Datos recibidos:', { name, description, is_active });

      // Validar que se proporcione al menos un campo para actualizar
      if (!name && description === undefined && is_active === undefined) {
        res.status(400).json({
          success: false,
          error: 'Se requiere al menos un campo (name, description, is_active) para actualizar'
        });
        return;
      }

      // Verificar que el environment existe
      const existingEnvironment = await this.prisma.environment.findUnique({
        where: { id_environment: id }
      });

      if (!existingEnvironment) {
        res.status(404).json({
          success: false,
          error: 'Environment no encontrado'
        });
        return;
      }

      // Validar unicidad del nombre si se está actualizando
      if (name) {
        const duplicateEnvironment = await this.prisma.environment.findFirst({
          where: {
            name: { equals: name, mode: 'insensitive' },
            NOT: { id_environment: id }
          }
        });

        if (duplicateEnvironment) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un environment con ese nombre'
          });
          return;
        }
      }

      // Preparar datos para actualización
      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (is_active !== undefined) updateData.is_active = is_active;

      const updatedEnvironment = await this.prisma.environment.update({
        where: { id_environment: id },
        data: updateData,
        select: {
          id_environment: true,
          code: true,
          name: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log(`✅ Environment actualizado: ${updatedEnvironment.name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Environment actualizado exitosamente',
        data: updatedEnvironment
      });

    } catch (error: any) {
      console.error('❌ Error en EnvironmentController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar environment',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/environments
   * Crear un nuevo environment
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { code, name, description } = req.body;

      console.log('🆕 Creando nuevo environment...');
      console.log('📝 Datos recibidos:', { code, name, description });

      // Validaciones
      if (!code || !name) {
        res.status(400).json({
          success: false,
          error: 'Código y nombre son obligatorios'
        });
        return;
      }

      // Validar unicidad del código
      const existingByCode = await this.prisma.environment.findFirst({
        where: { code }
      });

      if (existingByCode) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un environment con ese código'
        });
        return;
      }

      // Validar unicidad del nombre
      const existingByName = await this.prisma.environment.findFirst({
        where: { 
          name: { equals: name, mode: 'insensitive' }
        }
      });

      if (existingByName) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un environment con ese nombre'
        });
        return;
      }

      const newEnvironment = await this.prisma.environment.create({
        data: {
          code,
          name,
          description
        }
      });

      console.log(`✅ Environment creado: ${newEnvironment.name} (${newEnvironment.code})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Environment creado exitosamente',
        data: newEnvironment
      });

    } catch (error: any) {
      console.error('❌ Error en EnvironmentController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear environment',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/environments/:id
   * Eliminar un environment (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando environment con ID: ${id}`);

      // Verificar que el environment exista
      const existingEnvironment = await this.prisma.environment.findUnique({
        where: { id_environment: id },
        select: {
          id_environment: true,
          code: true,
          name: true,
          _count: {
            select: {
              companies: true
            }
          }
        }
      });

      if (!existingEnvironment) {
        res.status(404).json({
          success: false,
          error: 'Environment no encontrado'
        });
        return;
      }

      // Verificar si tiene datos relacionados
      const hasRelatedData = existingEnvironment._count.companies > 0;

      if (hasRelatedData) {
        res.status(400).json({
          success: false,
          error: 'No se puede eliminar el environment porque tiene datos relacionados (empresas)',
          related_data: {
            companies: existingEnvironment._count.companies
          }
        });
        return;
      }

      // Realizar hard delete
      await this.prisma.environment.delete({
        where: { id_environment: id }
      });

      console.log(`✅ Environment eliminado: ${existingEnvironment.name} (${existingEnvironment.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Environment eliminado exitosamente',
        data: {
          id_environment: existingEnvironment.id_environment,
          code: existingEnvironment.code,
          name: existingEnvironment.name
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EnvironmentController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar environment',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/environments/health
   * Health check del servicio de environments
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de environments operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        create: 'POST /api/environments',
        getAll: 'GET /api/environments',
        getById: 'GET /api/environments/:id',
        update: 'PUT /api/environments/:id',
        delete: 'DELETE /api/environments/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupEnvironmentRoutes(router: any): void {
  const controller = new EnvironmentController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/environments/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));
  
  // Rutas de environments
  router.post('/api/environments', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.create(req, res));
  router.get('/api/environments', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/environments/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
  router.put('/api/environments/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/environments/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.delete(req, res));
}
