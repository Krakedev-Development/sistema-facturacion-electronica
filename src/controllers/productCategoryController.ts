import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class ProductCategoryController {
  /**
   * GET /api/product-categories
   * Obtener todas las categorías de productos
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { id_company, id_category, is_active } = req.query;
      
      console.log('🔍 Obteniendo categorías de productos...');
      console.log('📝 Filtros:', { id_company, id_category, is_active });
      
      // Debug: verificar si la categoría existe
      if (id_category && id_category !== 'null' && id_category !== '') {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(id_category as string)) {
          console.log('🔍 Verificando si la categoría existe en BD...');
          const categoryExists = await prisma.productCategory.findUnique({
            where: { id_category: id_category as string },
            select: { id_category: true, name: true, company_id: true }
          });
          console.log('📊 Categoría encontrada en BD:', categoryExists);
        }
      }

      // Construir filtros
      const where: any = {};
      
      if (id_company) {
        where.company_id = id_company;
      }
      
      if (id_category !== undefined) {
        if (id_category === 'null' || id_category === '') {
          console.log('🔍 Buscando categorías raíz (parent_id = null)');
          where.parent_id = null; // Categorías raíz
        } else {
          // Verificar si es un UUID válido
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (uuidRegex.test(id_category as string)) {
            console.log('🔍 Buscando categoría específica por ID:', id_category);
            // Si es UUID válido, buscar la categoría específica por su ID
            where.id_category = id_category;
          } else {
            console.log('🔍 Buscando subcategorías de:', id_category);
            // Si no es UUID válido, buscar subcategorías (lógica anterior)
            where.parent_id = id_category;
          }
        }
      }
      
      if (is_active !== undefined) {
        where.is_active = is_active === 'true';
      }

      console.log('🔍 Consulta WHERE construida:', JSON.stringify(where, null, 2));

      // Debug: probar consulta directa
      console.log('🔍 Probando consulta directa...');
      const directTest = await prisma.productCategory.findMany({
        where: { 
          company_id: id_company,
          id_category: id_category as string
        },
        select: {
          id_category: true,
          company_id: true,
          name: true,
          description: true,
          parent_id: true,
          is_active: true
        }
      });
      console.log('📊 Consulta directa resultado:', directTest);

      const categories = await prisma.productCategory.findMany({
        where,
        select: {
          id_category: true,
          company_id: true,
          name: true,
          description: true,
          parent_id: true,
          is_active: true
        },
        orderBy: [
          { company_id: 'asc' },
          { name: 'asc' }
        ]
      });

      console.log(`   📊 Categorías encontradas: ${categories.length}`);
      console.log('📊 Resultado:', JSON.stringify(categories, null, 2));

      res.json({
        code: "200",
        success: true,
        data: categories
      });

    } catch (error: any) {
      console.error('❌ Error en ProductCategoryController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener categorías de productos',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/product-categories/:id
   * Obtener una categoría de producto por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando categoría de producto con ID: ${id}`);

      const category = await prisma.productCategory.findUnique({
        where: { id_category: id },
        select: {
          id_category: true,
          company_id: true,
          name: true,
          description: true,
          parent_id: true,
          is_active: true
        }
      });

      if (!category) {
        res.status(404).json({
          success: false,
          error: 'Categoría de producto no encontrada'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: category
      });

    } catch (error: any) {
      console.error('❌ Error en ProductCategoryController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * POST /api/product-categories
   * Crear una nueva categoría de producto
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { company_id, name, description, parent_id } = req.body;

      console.log('🆕 Creando nueva categoría de producto...');
      console.log('📝 Datos recibidos:', { company_id, name, description, parent_id });

      // Validaciones básicas
      if (!company_id || !name) {
        res.status(400).json({
          success: false,
          error: 'company_id y name son obligatorios'
        });
        return;
      }

      // Verificar que la compañía existe
      const company = await prisma.company.findUnique({
        where: { id_company: company_id }
      });

      if (!company) {
        res.status(404).json({
          success: false,
          error: 'Compañía no encontrada'
        });
        return;
      }

      // Si se especifica parent_id, verificar que existe y pertenece a la misma compañía
      if (parent_id) {
        const parentCategory = await prisma.productCategory.findUnique({
          where: { id_category: parent_id }
        });

        if (!parentCategory) {
          res.status(404).json({
            success: false,
            error: 'Categoría padre no encontrada'
          });
          return;
        }

        if (parentCategory.company_id !== company_id) {
          res.status(400).json({
            success: false,
            error: 'La categoría padre debe pertenecer a la misma compañía'
          });
          return;
        }
      }

      // Validar unicidad del nombre dentro de la compañía y nivel
      const existingCategory = await prisma.productCategory.findFirst({
        where: {
          company_id,
          name: { equals: name, mode: 'insensitive' },
          parent_id: parent_id || null
        }
      });

      if (existingCategory) {
        res.status(409).json({
          success: false,
          error: 'Ya existe una categoría con ese nombre en el mismo nivel'
        });
        return;
      }

      const newCategory = await prisma.productCategory.create({
        data: {
          company_id,
          name,
          description,
          parent_id: parent_id || null
        },
        select: {
          id_category: true,
          company_id: true,
          name: true,
          description: true,
          parent_id: true,
          is_active: true
        }
      });

      console.log(`✅ Categoría de producto creada: ${newCategory.name} (${newCategory.id_category})`);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Categoría de producto creada exitosamente',
        data: newCategory
      });

    } catch (error: any) {
      console.error('❌ Error en ProductCategoryController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al crear categoría de producto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/product-categories/:id
   * Actualizar una categoría de producto existente
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, description, parent_id, is_active } = req.body;

      console.log(`🔄 Actualizando categoría de producto con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que la categoría existe
      const existingCategory = await prisma.productCategory.findUnique({ 
        where: { id_category: id },
        include: {
          company: true,
          children: true
        }
      });
      
      if (!existingCategory) {
        res.status(404).json({ success: false, error: 'Categoría de producto no encontrada' });
        return;
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};

      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Validar parent_id si se proporciona
      if (parent_id !== undefined) {
        if (parent_id === null || parent_id === '') {
          updateData.parent_id = null;
        } else {
          // Verificar que la categoría padre existe y pertenece a la misma compañía
          const parentCategory = await prisma.productCategory.findUnique({
            where: { id_category: parent_id }
          });

          if (!parentCategory) {
            res.status(404).json({
              success: false,
              error: 'Categoría padre no encontrada'
            });
            return;
          }

          if (parentCategory.company_id !== existingCategory.company_id) {
            res.status(400).json({
              success: false,
              error: 'La categoría padre debe pertenecer a la misma compañía'
            });
            return;
          }

          // Verificar que no se está creando un ciclo (categoría no puede ser padre de sí misma o sus descendientes)
          if (parent_id === id) {
            res.status(400).json({
              success: false,
              error: 'Una categoría no puede ser padre de sí misma'
            });
            return;
          }

          // Verificar que no se está creando un ciclo con descendientes
          const isDescendant = await this.isDescendant(id, parent_id);
          if (isDescendant) {
            res.status(400).json({
              success: false,
              error: 'No se puede asignar una categoría descendiente como padre'
            });
            return;
          }

          updateData.parent_id = parent_id;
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

      // Validar unicidad del nombre si se cambia
      if (name && name !== existingCategory.name) {
        const duplicateName = await prisma.productCategory.findFirst({
          where: {
            company_id: existingCategory.company_id,
            name: { equals: name, mode: 'insensitive' },
            parent_id: updateData.parent_id !== undefined ? updateData.parent_id : existingCategory.parent_id,
            id_category: { not: id }
          }
        });

        if (duplicateName) {
          res.status(409).json({
            success: false,
            error: 'Ya existe una categoría con ese nombre en el mismo nivel'
          });
          return;
        }
      }

      const updatedCategory = await prisma.productCategory.update({
        where: { id_category: id },
        data: updateData,
        select: {
          id_category: true,
          company_id: true,
          name: true,
          description: true,
          parent_id: true,
          is_active: true
        }
      });

      console.log(`✅ Categoría de producto actualizada: ${updatedCategory.name} (${updatedCategory.id_category})`);

      res.json({
        code: "200",
        success: true,
        message: 'Categoría de producto actualizada exitosamente',
        data: updatedCategory
      });

    } catch (error: any) {
      console.error('❌ Error en ProductCategoryController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar categoría de producto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/product-categories/:id
   * Eliminar una categoría de producto de la base de datos (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando categoría de producto con ID: ${id}`);

      // Verificar que la categoría existe
      const existingCategory = await prisma.productCategory.findUnique({ 
        where: { id_category: id },
        select: {
          id_category: true,
          name: true,
          description: true,
          company_id: true
        }
      });
      
      if (!existingCategory) {
        res.status(404).json({ success: false, error: 'Categoría de producto no encontrada' });
        return;
      }

      // Verificar si hay productos usando esta categoría
      const productsCount = await prisma.product.count({
        where: { category_id: id }
      });

      if (productsCount > 0) {
        res.status(409).json({
          success: false,
          error: 'No se puede eliminar esta categoría porque tiene productos asociados'
        });
        return;
      }

      // Verificar si hay subcategorías
      const childrenCount = await prisma.productCategory.count({
        where: { parent_id: id }
      });

      if (childrenCount > 0) {
        res.status(409).json({
          success: false,
          error: 'No se puede eliminar esta categoría porque tiene subcategorías asociadas'
        });
        return;
      }

      // Eliminar la categoría de la base de datos (hard delete)
      await prisma.productCategory.delete({
        where: { id_category: id }
      });

      console.log(`✅ Categoría de producto eliminada permanentemente: ${existingCategory.name} (${existingCategory.id_category})`);

      res.json({
        code: "200",
        success: true,
        message: 'Categoría de producto eliminada exitosamente de la base de datos',
        data: {
          id_category: existingCategory.id_category,
          name: existingCategory.name,
          description: existingCategory.description,
          company_id: existingCategory.company_id,
          deleted_at: new Date().toISOString()
        }
      });

    } catch (error: any) {
      console.error('❌ Error en ProductCategoryController.delete:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar categoría de producto',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * Verificar si una categoría es descendiente de otra
   */
  private async isDescendant(categoryId: string, potentialParentId: string): Promise<boolean> {
    const children = await prisma.productCategory.findMany({
      where: { parent_id: categoryId },
      select: { id_category: true }
    });

    for (const child of children) {
      if (child.id_category === potentialParentId) {
        return true;
      }
      
      // Verificar recursivamente
      const isDescendantRecursive = await this.isDescendant(child.id_category, potentialParentId);
      if (isDescendantRecursive) {
        return true;
      }
    }

    return false;
  }

  /**
   * GET /api/product-categories/health
   * Health check del servicio de categorías de productos
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de categorías de productos operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/product-categories',
        getById: 'GET /api/product-categories/:id',
        create: 'POST /api/product-categories',
        update: 'PUT /api/product-categories/:id',
        delete: 'DELETE /api/product-categories/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupProductCategoryRoutes(router: any): void {
  const controller = new ProductCategoryController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/product-categories/health', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de categorías de productos
  router.get('/api/product-categories', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/product-categories/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
  router.post('/api/product-categories', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.create(req, res));
  router.put('/api/product-categories/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.update(req, res));
  router.delete('/api/product-categories/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.delete(req, res));
}
