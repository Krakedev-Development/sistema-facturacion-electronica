import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class TaxTypeController {
  /**
   * GET /api/tax-types
   * Obtener todos los tipos de impuestos
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 Obteniendo tipos de impuestos...');

      const taxTypes = await prisma.taxType.findMany({
        where: { is_active: true },
        orderBy: { code: 'asc' }
      });

      console.log(`   📊 Tipos de impuestos encontrados: ${taxTypes.length}`);

      res.json({
        code: "200",
        success: true,
        data: taxTypes
      });

    } catch (error: any) {
      console.error('❌ Error en TaxTypeController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener tipos de impuestos',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-types/:id
   * Obtener un tipo de impuesto por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando tipo de impuesto con ID: ${id}`);

      const taxType = await prisma.taxType.findUnique({
        where: { id_tax_type: id }
      });

      if (!taxType) {
        res.status(404).json({
          success: false,
          error: 'Tipo de impuesto no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: taxType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxTypeController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/tax-types
   * Crear un nuevo tipo de impuesto
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { code, name, description } = req.body;

      console.log('🆕 Creando nuevo tipo de impuesto...');
      console.log('📝 Datos recibidos:', { code, name, description });

      // Validaciones básicas
      if (!code || !name) {
        res.status(400).json({
          success: false,
          error: 'Código y nombre son obligatorios'
        });
        return;
      }

      // Validar unicidad del código
      const existingByCode = await prisma.taxType.findFirst({
        where: { code }
      });

      if (existingByCode) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de impuesto con ese código'
        });
        return;
      }

      // Validar unicidad del nombre
      const existingByName = await prisma.taxType.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' }
        }
      });

      if (existingByName) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de impuesto con ese nombre'
        });
        return;
      }

      const newTaxType = await prisma.taxType.create({
        data: {
          code,
          name,
          description
        }
      });

      console.log(`✅ Tipo de impuesto creado: ${newTaxType.name} (${newTaxType.code})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Tipo de impuesto creado exitosamente',
        data: newTaxType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxTypeController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear tipo de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/tax-types/:id
   * Actualizar un tipo de impuesto existente
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { code, name, description, is_active } = req.body;

      console.log(`🔄 Actualizando tipo de impuesto con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el tipo de impuesto exista
      const existingTaxType = await prisma.taxType.findUnique({ where: { id_tax_type: id } });
      if (!existingTaxType) {
        res.status(404).json({ success: false, error: 'Tipo de impuesto no encontrado' });
        return;
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};

      if (code !== undefined) updateData.code = code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Validar unicidad del código si se cambia
      if (code && code !== existingTaxType.code) {
        const duplicateCode = await prisma.taxType.findFirst({
          where: { code }
        });
        if (duplicateCode) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de impuesto con ese código'
          });
          return;
        }
      }

      // Validar unicidad del nombre si se cambia
      if (name && name !== existingTaxType.name) {
        const duplicateName = await prisma.taxType.findFirst({
          where: {
            name: { equals: name, mode: 'insensitive' }
          }
        });
        if (duplicateName) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de impuesto con ese nombre'
          });
          return;
        }
      }

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          error: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      const updatedTaxType = await prisma.taxType.update({
        where: { id_tax_type: id },
        data: updateData
      });

      console.log(`✅ Tipo de impuesto actualizado: ${updatedTaxType.name} (${updatedTaxType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de impuesto actualizado exitosamente',
        data: updatedTaxType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxTypeController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar tipo de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/tax-types/:id
   * Eliminar un tipo de impuesto de la base de datos (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando tipo de impuesto con ID: ${id}`);

      // Verificar que el tipo de impuesto exista
      const existingTaxType = await prisma.taxType.findUnique({ 
        where: { id_tax_type: id }
      });
      
      if (!existingTaxType) {
        res.status(404).json({ success: false, error: 'Tipo de impuesto no encontrado' });
        return;
      }

      // Verificar si hay tasas de impuestos usando este tipo
      const taxRatesUsingType = await prisma.taxRate.findFirst({
        where: { tax_type_id: id }
      });

      if (taxRatesUsingType) {
        res.status(409).json({
          success: false,
          error: 'No se puede eliminar este tipo de impuesto porque tiene tasas de impuestos asociadas'
        });
        return;
      }

      // Eliminar el tipo de impuesto de la base de datos (hard delete)
      await prisma.taxType.delete({
        where: { id_tax_type: id }
      });

      console.log(`✅ Tipo de impuesto eliminado permanentemente: ${existingTaxType.name} (${existingTaxType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de impuesto eliminado exitosamente de la base de datos',
        data: {
          id_tax_type: existingTaxType.id_tax_type,
          code: existingTaxType.code,
          name: existingTaxType.name,
          description: existingTaxType.description,
          deleted_at: new Date().toISOString()
        }
      });

    } catch (error: any) {
      console.error('❌ Error en TaxTypeController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar tipo de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-types/health
   * Health check del servicio de tipos de impuestos
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de tipos de impuestos operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/tax-types',
        getById: 'GET /api/tax-types/:id',
        create: 'POST /api/tax-types',
        update: 'PUT /api/tax-types/:id',
        delete: 'DELETE /api/tax-types/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupTaxTypeRoutes(router: any): void {
  const controller = new TaxTypeController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/tax-types/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de tipos de impuestos
  router.get('/api/tax-types', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/tax-types/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
  router.post('/api/tax-types', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.create(req, res));
  router.put('/api/tax-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/tax-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.delete(req, res));
}

