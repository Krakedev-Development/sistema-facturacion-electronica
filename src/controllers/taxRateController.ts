import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class TaxRateController {
  /**
   * GET /api/tax-rates
   * Obtener todas las tasas de impuestos
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 Obteniendo tasas de impuestos...');

      const taxRates = await prisma.taxRate.findMany({
        where: { is_active: true },
        include: {
          tax_type: {
            select: {
              id_tax_type: true,
              code: true,
              name: true,
              description: true
            }
          }
        },
        orderBy: [
          { tax_type: { code: 'asc' } },
          { code_percentage: 'asc' }
        ]
      });

      console.log(`   📊 Tasas de impuestos encontradas: ${taxRates.length}`);

      res.json({
        code: "200",
        success: true,
        data: taxRates
      });

    } catch (error: any) {
      console.error('❌ Error en TaxRateController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener tasas de impuestos',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-rates/:id
   * Obtener una tasa de impuesto por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando tasa de impuesto con ID: ${id}`);

      const taxRate = await prisma.taxRate.findUnique({
        where: { id_tax_rate: id },
        include: {
          tax_type: {
            select: {
              id_tax_type: true,
              code: true,
              name: true,
              description: true
            }
          }
        }
      });

      if (!taxRate) {
        res.status(404).json({
          success: false,
          error: 'Tasa de impuesto no encontrada'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: taxRate
      });

    } catch (error: any) {
      console.error('❌ Error en TaxRateController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/tax-rates
   * Crear una nueva tasa de impuesto
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const {
        tax_type_id,
        code_percentage,
        calc_mode,
        percent_value,
        specific_value,
        description,
        valid_from,
        valid_to
      } = req.body;

      console.log('🆕 Creando nueva tasa de impuesto...');
      console.log('📝 Datos recibidos:', req.body);

      // Validaciones básicas
      if (!tax_type_id || !code_percentage || !calc_mode) {
        res.status(400).json({
          success: false,
          error: 'tax_type_id, code_percentage y calc_mode son obligatorios'
        });
        return;
      }

      // Validar que el tipo de impuesto exista
      const taxType = await prisma.taxType.findUnique({ where: { id_tax_type: tax_type_id } });
      if (!taxType) {
        res.status(404).json({ success: false, error: 'Tipo de impuesto no encontrado' });
        return;
      }

      // Validar unicidad del code_percentage dentro del tipo de impuesto
      const existingTaxRate = await prisma.taxRate.findFirst({
        where: {
          tax_type_id,
          code_percentage
        }
      });

      if (existingTaxRate) {
        res.status(409).json({
          success: false,
          error: 'Ya existe una tasa de impuesto con este código de porcentaje para este tipo de impuesto'
        });
        return;
      }

      // Validar que se proporcione el valor correcto según el modo de cálculo
      if (calc_mode === 'PERCENT' && percent_value === undefined) {
        res.status(400).json({
          success: false,
          error: 'percent_value es requerido cuando calc_mode es PERCENT'
        });
        return;
      }

      if (calc_mode === 'SPECIFIC' && specific_value === undefined) {
        res.status(400).json({
          success: false,
          error: 'specific_value es requerido cuando calc_mode es SPECIFIC'
        });
        return;
      }

      const newTaxRate = await prisma.taxRate.create({
        data: {
          tax_type_id,
          code_percentage,
          calc_mode,
          percent_value: calc_mode === 'PERCENT' ? percent_value : null,
          specific_value: calc_mode === 'SPECIFIC' ? specific_value : null,
          description,
          valid_from: valid_from ? new Date(valid_from) : new Date(),
          valid_to: valid_to ? new Date(valid_to) : null
        },
        include: {
          tax_type: {
            select: {
              id_tax_type: true,
              code: true,
              name: true,
              description: true
            }
          }
        }
      });

      console.log(`✅ Tasa de impuesto creada: ${newTaxRate.code_percentage} (${newTaxRate.id_tax_rate})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Tasa de impuesto creada exitosamente',
        data: newTaxRate
      });

    } catch (error: any) {
      console.error('❌ Error en TaxRateController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear tasa de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/tax-rates/:id
   * Actualizar una tasa de impuesto existente
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        tax_type_id,
        code_percentage,
        calc_mode,
        percent_value,
        specific_value,
        description,
        valid_from,
        valid_to,
        is_active
      } = req.body;

      console.log(`🔄 Actualizando tasa de impuesto con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que la tasa de impuesto exista
      const existingTaxRate = await prisma.taxRate.findUnique({ where: { id_tax_rate: id } });
      if (!existingTaxRate) {
        res.status(404).json({ success: false, error: 'Tasa de impuesto no encontrada' });
        return;
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};

      if (tax_type_id !== undefined) updateData.tax_type_id = tax_type_id;
      if (code_percentage !== undefined) updateData.code_percentage = code_percentage;
      if (calc_mode !== undefined) updateData.calc_mode = calc_mode;
      if (percent_value !== undefined) updateData.percent_value = percent_value;
      if (specific_value !== undefined) updateData.specific_value = specific_value;
      if (description !== undefined) updateData.description = description;
      if (valid_from !== undefined) updateData.valid_from = new Date(valid_from);
      if (valid_to !== undefined) updateData.valid_to = valid_to ? new Date(valid_to) : null;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Validar unicidad del code_percentage si se cambia
      if (code_percentage && code_percentage !== existingTaxRate.code_percentage) {
        const duplicateCode = await prisma.taxRate.findFirst({
          where: {
            tax_type_id: tax_type_id || existingTaxRate.tax_type_id,
            code_percentage
          }
        });
        if (duplicateCode) {
          res.status(409).json({
            success: false,
            error: 'Ya existe una tasa de impuesto con este código de porcentaje para este tipo de impuesto'
          });
          return;
        }
      }

      // Verificar tipo de impuesto si se proporciona
      if (tax_type_id) {
        const taxType = await prisma.taxType.findUnique({ where: { id_tax_type: tax_type_id } });
        if (!taxType) {
          res.status(404).json({ success: false, error: 'Tipo de impuesto no encontrado' });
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

      const updatedTaxRate = await prisma.taxRate.update({
        where: { id_tax_rate: id },
        data: updateData,
        include: {
          tax_type: {
            select: {
              id_tax_type: true,
              code: true,
              name: true,
              description: true
            }
          }
        }
      });

      console.log(`✅ Tasa de impuesto actualizada: ${updatedTaxRate.code_percentage} (${updatedTaxRate.id_tax_rate})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tasa de impuesto actualizada exitosamente',
        data: updatedTaxRate
      });

    } catch (error: any) {
      console.error('❌ Error en TaxRateController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar tasa de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/tax-rates/:id
   * Eliminar una tasa de impuesto de la base de datos (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando tasa de impuesto con ID: ${id}`);

      // Verificar que la tasa de impuesto exista
      const existingTaxRate = await prisma.taxRate.findUnique({ 
        where: { id_tax_rate: id },
        include: {
          tax_type: {
            select: {
              id_tax_type: true,
              code: true,
              name: true,
              description: true
            }
          }
        }
      });
      
      if (!existingTaxRate) {
        res.status(404).json({ success: false, error: 'Tasa de impuesto no encontrada' });
        return;
      }

      // Verificar si hay productos usando esta tasa de impuesto
      const productsUsingTaxRate = await prisma.productTax.findFirst({
        where: { tax_rate_id: id }
      });

      if (productsUsingTaxRate) {
        res.status(409).json({
          success: false,
          error: 'No se puede eliminar esta tasa de impuesto porque está siendo utilizada por productos'
        });
        return;
      }

      // Eliminar la tasa de impuesto de la base de datos (hard delete)
      await prisma.taxRate.delete({
        where: { id_tax_rate: id }
      });

      console.log(`✅ Tasa de impuesto eliminada permanentemente: ${existingTaxRate.code_percentage} (${existingTaxRate.id_tax_rate})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tasa de impuesto eliminada exitosamente de la base de datos',
        data: {
          id_tax_rate: existingTaxRate.id_tax_rate,
          code_percentage: existingTaxRate.code_percentage,
          description: existingTaxRate.description,
          tax_type: existingTaxRate.tax_type,
          deleted_at: new Date().toISOString()
        }
      });

    } catch (error: any) {
      console.error('❌ Error en TaxRateController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar tasa de impuesto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-rates/health
   * Health check del servicio de tasas de impuestos
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de tasas de impuestos operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/tax-rates',
        getById: 'GET /api/tax-rates/:id',
        create: 'POST /api/tax-rates',
        update: 'PUT /api/tax-rates/:id',
        delete: 'DELETE /api/tax-rates/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupTaxRateRoutes(router: any): void {
  const controller = new TaxRateController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/tax-rates/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de tasas de impuestos
  router.get('/api/tax-rates', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE),(req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/tax-rates/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE),(req: Request, res: Response) => controller.getById(req, res));
  router.post('/api/tax-rates', requireRoles(UserRole.ADMINISTRADOR),(req: Request, res: Response) => controller.create(req, res));
  router.put('/api/tax-rates/:id', requireRoles(UserRole.ADMINISTRADOR),(req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/tax-rates/:id', requireRoles(UserRole.ADMINISTRADOR),(req: Request, res: Response) => controller.delete(req, res));
}
