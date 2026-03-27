import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

export class IdentificationTypeController {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * GET /api/identification-types
   * Obtener todos los tipos de identificación activos
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 Obteniendo tipos de identificación...');

      const identificationTypes = await this.prisma.identificationType.findMany({
        where: { is_active: true },
        select: {
          id_identification_type: true,
          code: true,
          name: true,
          description: true,
          is_active: true
        },
        orderBy: { code: 'asc' }
      });

      console.log(`   📊 Tipos de identificación encontrados: ${identificationTypes.length}`);

      res.json({
        code: "200",
        success: true,
        data: identificationTypes
      });

    } catch (error: any) {
      console.error('❌ Error en IdentificationTypeController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener tipos de identificación',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/identification-types/:id
   * Obtener un tipo de identificación por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando tipo de identificación con ID: ${id}`);

      const identificationType = await this.prisma.identificationType.findUnique({
        where: { id_identification_type: id },
        select: {
          id_identification_type: true,
          code: true,
          name: true,
          description: true,
          is_active: true
        }
      });

      if (!identificationType) {
        res.status(404).json({
          success: false,
          error: 'Tipo de identificación no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: identificationType
      });

    } catch (error: any) {
      console.error('❌ Error en IdentificationTypeController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener tipo de identificación',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/identification-types
   * Crear un nuevo tipo de identificación
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { code, name, description } = req.body;

      console.log('🆕 Creando nuevo tipo de identificación...');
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
      const existingByCode = await this.prisma.identificationType.findFirst({
        where: { code }
      });

      if (existingByCode) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de identificación con ese código'
        });
        return;
      }

      // Validar unicidad del nombre
      const existingByName = await this.prisma.identificationType.findFirst({
        where: { 
          name: { equals: name, mode: 'insensitive' }
        }
      });

      if (existingByName) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de identificación con ese nombre'
        });
        return;
      }

      const newIdentificationType = await this.prisma.identificationType.create({
        data: {
          code,
          name,
          description
        }
      });

      console.log(`✅ Tipo de identificación creado: ${newIdentificationType.name} (${newIdentificationType.code})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Tipo de identificación creado exitosamente',
        data: newIdentificationType
      });

    } catch (error: any) {
      console.error('❌ Error en IdentificationTypeController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear tipo de identificación',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/identification-types/:id
   * Actualizar un tipo de identificación
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { code, name, description, is_active } = req.body;

      console.log(`🔄 Actualizando tipo de identificación con ID: ${id}`);
      console.log('📝 Datos recibidos:', { code, name, description, is_active });

      // Verificar que el tipo de identificación exista
      const existingType = await this.prisma.identificationType.findUnique({
        where: { id_identification_type: id }
      });

      if (!existingType) {
        res.status(404).json({
          success: false,
          error: 'Tipo de identificación no encontrado'
        });
        return;
      }

      // Validar unicidad del código si se intenta cambiar
      if (code && code !== existingType.code) {
        const duplicateCode = await this.prisma.identificationType.findFirst({
          where: { code }
        });

        if (duplicateCode) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de identificación con ese código'
          });
          return;
        }
      }

      // Validar unicidad del nombre si se intenta cambiar
      if (name && name !== existingType.name) {
        const duplicateName = await this.prisma.identificationType.findFirst({
          where: { 
            name: { equals: name, mode: 'insensitive' }
          }
        });

        if (duplicateName) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de identificación con ese nombre'
          });
          return;
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (code !== undefined) updateData.code = code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          error: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar tipo de identificación
      const updatedType = await this.prisma.identificationType.update({
        where: { id_identification_type: id },
        data: updateData,
        select: {
          id_identification_type: true,
          code: true,
          name: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log(`✅ Tipo de identificación actualizado: ${updatedType.name} (${updatedType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de identificación actualizado exitosamente',
        data: updatedType
      });

    } catch (error: any) {
      console.error('❌ Error en IdentificationTypeController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar tipo de identificación',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/identification-types/:id
   * Eliminar un tipo de identificación (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando tipo de identificación con ID: ${id}`);

      // Verificar que el tipo de identificación exista
      const existingType = await this.prisma.identificationType.findUnique({
        where: { id_identification_type: id },
        select: {
          id_identification_type: true,
          code: true,
          name: true,
          _count: {
            select: {
              companies: true,
              customers: true
            }
          }
        }
      });

      if (!existingType) {
        res.status(404).json({
          success: false,
          error: 'Tipo de identificación no encontrado'
        });
        return;
      }

      // Verificar si tiene datos relacionados
      const hasRelatedData = existingType._count.companies > 0 || existingType._count.customers > 0;

      if (hasRelatedData) {
        res.status(400).json({
          success: false,
          error: 'No se puede eliminar el tipo de identificación porque tiene datos relacionados (empresas o clientes)',
          related_data: {
            companies: existingType._count.companies,
            customers: existingType._count.customers
          }
        });
        return;
      }

      // Realizar hard delete
      await this.prisma.identificationType.delete({
        where: { id_identification_type: id }
      });

      console.log(`✅ Tipo de identificación eliminado: ${existingType.name} (${existingType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de identificación eliminado exitosamente',
        data: {
          id_identification_type: existingType.id_identification_type,
          code: existingType.code,
          name: existingType.name
        }
      });

    } catch (error: any) {
      console.error('❌ Error en IdentificationTypeController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar tipo de identificación',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/identification-types/health
   * Health check del servicio de tipos de identificación
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de tipos de identificación operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/identification-types',
        getById: 'GET /api/identification-types/:id',
        create: 'POST /api/identification-types',
        update: 'PUT /api/identification-types/:id',
        delete: 'DELETE /api/identification-types/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupIdentificationTypeRoutes(router: any): void {
  const controller = new IdentificationTypeController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/identification-types/health', (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de tipos de identificación
  router.post('/api/identification-types', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.create(req, res));
  router.get('/api/identification-types', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/identification-types/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
  router.put('/api/identification-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/identification-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.delete(req, res));
}
