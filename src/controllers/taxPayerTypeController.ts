import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  },
  // Configurar timeout de 5 minutos para operaciones de base de datos
  log: ['query', 'info', 'warn', 'error']
});

export class TaxPayerTypeController {
  /**
   * GET /api/tax-payer-types
   * Obtener todos los tipos de contribuyentes
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 Obteniendo tipos de contribuyentes...');

      const taxPayerTypes = await prisma.taxPayerType.findMany({
        where: { is_active: true },
        orderBy: { code: 'asc' }
      });

      console.log(`   📊 Tipos de contribuyentes encontrados: ${taxPayerTypes.length}`);

      res.json({
        code: "200",
        success: true,
        data: taxPayerTypes
      });

    } catch (error: any) {
      console.error('❌ Error en TaxPayerTypeController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener tipos de contribuyentes',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-payer-types/:id
   * Obtener un tipo de contribuyente por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando tipo de contribuyente con ID: ${id}`);

      const taxPayerType = await prisma.taxPayerType.findUnique({
        where: { id_tax_payer_type: id }
      });

      if (!taxPayerType) {
        res.status(404).json({
          success: false,
          error: 'Tipo de contribuyente no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: taxPayerType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxPayerTypeController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/tax-payer-types
   * Crear un nuevo tipo de contribuyente
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { code, name, description } = req.body;

      console.log('🆕 Creando nuevo tipo de contribuyente...');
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
      const existingByCode = await prisma.taxPayerType.findFirst({
        where: { code }
      });

      if (existingByCode) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de contribuyente con ese código'
        });
        return;
      }

      // Validar unicidad del nombre
      const existingByName = await prisma.taxPayerType.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' }
        }
      });

      if (existingByName) {
        res.status(409).json({
          success: false,
          error: 'Ya existe un tipo de contribuyente con ese nombre'
        });
        return;
      }

      const newTaxPayerType = await prisma.taxPayerType.create({
        data: {
          code,
          name,
          description
        }
      });

      console.log(`✅ Tipo de contribuyente creado: ${newTaxPayerType.name} (${newTaxPayerType.code})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Tipo de contribuyente creado exitosamente',
        data: newTaxPayerType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxPayerTypeController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear tipo de contribuyente',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/tax-payer-types/:id
   * Actualizar un tipo de contribuyente existente
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { code, name, description, is_active } = req.body;

      console.log(`🔄 Actualizando tipo de contribuyente con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el tipo de contribuyente exista
      const existingTaxPayerType = await prisma.taxPayerType.findUnique({ where: { id_tax_payer_type: id } });
      if (!existingTaxPayerType) {
        res.status(404).json({ success: false, error: 'Tipo de contribuyente no encontrado' });
        return;
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};

      if (code !== undefined) updateData.code = code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Validar unicidad del código si se cambia
      if (code && code !== existingTaxPayerType.code) {
        const duplicateCode = await prisma.taxPayerType.findFirst({
          where: { code }
        });
        if (duplicateCode) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de contribuyente con ese código'
          });
          return;
        }
      }

      // Validar unicidad del nombre si se cambia
      if (name && name !== existingTaxPayerType.name) {
        const duplicateName = await prisma.taxPayerType.findFirst({
          where: {
            name: { equals: name, mode: 'insensitive' }
          }
        });
        if (duplicateName) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un tipo de contribuyente con ese nombre'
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

      const updatedTaxPayerType = await prisma.taxPayerType.update({
        where: { id_tax_payer_type: id },
        data: updateData
      });

      console.log(`✅ Tipo de contribuyente actualizado: ${updatedTaxPayerType.name} (${updatedTaxPayerType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de contribuyente actualizado exitosamente',
        data: updatedTaxPayerType
      });

    } catch (error: any) {
      console.error('❌ Error en TaxPayerTypeController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar tipo de contribuyente',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/tax-payer-types/:id
   * Eliminar un tipo de contribuyente de la base de datos (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando tipo de contribuyente con ID: ${id}`);

      // Verificar que el tipo de contribuyente exista
      const existingTaxPayerType = await prisma.taxPayerType.findUnique({ 
        where: { id_tax_payer_type: id }
      });
      
      if (!existingTaxPayerType) {
        res.status(404).json({ success: false, error: 'Tipo de contribuyente no encontrado' });
        return;
      }

      // Verificar si hay clientes usando este tipo de contribuyente
      const customersUsingType = await prisma.customer.findFirst({
        where: { tax_payer_type_id: id }
      });

      if (customersUsingType) {
        res.status(409).json({
          success: false,
          error: 'No se puede eliminar este tipo de contribuyente porque tiene clientes asociados'
        });
        return;
      }

      // Eliminar el tipo de contribuyente de la base de datos (hard delete)
      await prisma.taxPayerType.delete({
        where: { id_tax_payer_type: id }
      });

      console.log(`✅ Tipo de contribuyente eliminado permanentemente: ${existingTaxPayerType.name} (${existingTaxPayerType.code})`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de contribuyente eliminado exitosamente de la base de datos',
        data: {
          id_tax_payer_type: existingTaxPayerType.id_tax_payer_type,
          code: existingTaxPayerType.code,
          name: existingTaxPayerType.name,
          description: existingTaxPayerType.description,
          deleted_at: new Date().toISOString()
        }
      });

    } catch (error: any) {
      console.error('❌ Error en TaxPayerTypeController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar tipo de contribuyente',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/tax-payer-types/health
   * Health check del servicio de tipos de contribuyentes
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de tipos de contribuyentes operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/tax-payer-types',
        getById: 'GET /api/tax-payer-types/:id',
        create: 'POST /api/tax-payer-types',
        update: 'PUT /api/tax-payer-types/:id',
        delete: 'DELETE /api/tax-payer-types/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupTaxPayerTypeRoutes(router: any): void {
  const controller = new TaxPayerTypeController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/tax-payer-types/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de tipos de contribuyentes
  router.get('/api/tax-payer-types', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/tax-payer-types/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
  router.post('/api/tax-payer-types', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.create(req, res));
  router.put('/api/tax-payer-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/tax-payer-types/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.delete(req, res));
}
