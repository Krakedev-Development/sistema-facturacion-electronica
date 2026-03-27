import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

export class ProductController {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * POST /api/products
   * Crear un nuevo producto con sus impuestos
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const {
        // Datos del producto
        company_id,
        category_id,
        main_code,
        auxiliary_code,
        name,
        description,
        unit_measure,
        current_price,
        cost_price,
        stock_quantity,
        min_stock,
        max_stock,
        has_iva,
        iva_percentage,
        has_ice,
        ice_percentage,
        is_active,
        // Datos de impuestos
        taxes
      } = req.body;

      console.log('🆕 Creando nuevo producto...');
      console.log('📝 Datos recibidos:', { company_id, main_code, name, taxes });

      // Validaciones obligatorias
      if (!company_id) {
        res.status(400).json({
          success: false,
          message: 'El ID de la compañía es obligatorio'
        });
        return;
      }

      if (!main_code) {
        res.status(400).json({
          success: false,
          message: 'El código principal es obligatorio'
        });
        return;
      }

      if (!name) {
        res.status(400).json({
          success: false,
          message: 'El nombre del producto es obligatorio'
        });
        return;
      }

      if (current_price === undefined || current_price === null) {
        res.status(400).json({
          success: false,
          message: 'El precio actual es obligatorio'
        });
        return;
      }

      // Verificar que la compañía exista
      const company = await this.prisma.company.findUnique({
        where: { id_company: company_id }
      });

      if (!company) {
        res.status(404).json({
          success: false,
          message: 'La compañía especificada no existe'
        });
        return;
      }

      // Verificar que la categoría exista si se proporciona
      if (category_id) {
        const category = await this.prisma.productCategory.findUnique({
          where: { id_category: category_id }
        });

        if (!category) {
          res.status(404).json({
            success: false,
            message: 'La categoría especificada no existe'
          });
          return;
        }
      }

      // Verificar unicidad del código principal por compañía
      const existingProduct = await this.prisma.product.findFirst({
        where: {
          company_id,
          main_code
        }
      });

      if (existingProduct) {
        res.status(409).json({
          success: false,
          message: 'Ya existe un producto con ese código principal en esta compañía'
        });
        return;
      }

      // Crear producto y sus impuestos en una transacción
      const result = await this.prisma.$transaction(async (tx) => {
        // Crear producto
        const product = await tx.product.create({
          data: {
            company_id,
            category_id: category_id || null,
            main_code,
            auxiliary_code: auxiliary_code || null,
            name,
            description: description || null,
            unit_measure: unit_measure || null,
            current_price,
            cost_price: cost_price || 0,
            stock_quantity: stock_quantity || 0,
            min_stock: min_stock || 0,
            max_stock: max_stock || null,
            has_iva: has_iva !== undefined ? has_iva : true,
            iva_percentage: iva_percentage || 12,
            has_ice: has_ice !== undefined ? has_ice : false,
            ice_percentage: ice_percentage || 0,
            is_active: is_active !== undefined ? is_active : true
          }
        });

        // Crear historial de precios
        await tx.productPriceHistory.create({
          data: {
            product_id: product.id_product,
            old_price: 0,
            new_price: current_price,
            old_cost: 0,
            new_cost: cost_price || 0,
            reason: 'Precio inicial del producto'
          }
        });

        // Crear impuestos del producto si se proporcionan
        let productTaxes = [];
        if (taxes && Array.isArray(taxes) && taxes.length > 0) {
          for (const tax of taxes) {
            // Verificar que la tasa de impuesto exista
            const taxRate = await tx.taxRate.findUnique({
              where: { id_tax_rate: tax.tax_rate_id }
            });

            if (!taxRate) {
              throw new Error(`La tasa de impuesto ${tax.tax_rate_id} no existe`);
            }

            const productTax = await tx.productTax.create({
              data: {
                product_id: product.id_product,
                tax_rate_id: tax.tax_rate_id,
                override_mode: tax.override_mode || null,
                override_percent: tax.override_percent || null,
                override_specific: tax.override_specific || null,
                is_default: tax.is_default !== undefined ? tax.is_default : true,
                sort_order: tax.sort_order || 0
              }
            });

            productTaxes.push(productTax);
          }
        }

        return { product, productTaxes };
      });

      console.log('✅ Producto creado exitosamente:', result.product.id_product);

      // Obtener datos completos del producto con relaciones
      const productWithRelations = await this.prisma.product.findUnique({
        where: { id_product: result.product.id_product },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          category: {
            select: {
              id_category: true,
              name: true,
              description: true
            }
          },
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: {
                    select: {
                      id_tax_type: true,
                      code: true,
                      name: true
                    }
                  }
                }
              }
            },
            orderBy: { sort_order: 'asc' }
          }
        }
      });

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Producto creado exitosamente',
        data: {
          product: {
            id_product: productWithRelations?.id_product,
            company_id: productWithRelations?.company_id,
            category_id: productWithRelations?.category_id,
            main_code: productWithRelations?.main_code,
            auxiliary_code: productWithRelations?.auxiliary_code,
            name: productWithRelations?.name,
            description: productWithRelations?.description,
            unit_measure: productWithRelations?.unit_measure,
            current_price: productWithRelations?.current_price,
            cost_price: productWithRelations?.cost_price,
            stock_quantity: productWithRelations?.stock_quantity,
            min_stock: productWithRelations?.min_stock,
            max_stock: productWithRelations?.max_stock,
            has_iva: productWithRelations?.has_iva,
            iva_percentage: productWithRelations?.iva_percentage,
            has_ice: productWithRelations?.has_ice,
            ice_percentage: productWithRelations?.ice_percentage,
            is_active: productWithRelations?.is_active,
            created_at: productWithRelations?.created_at,
            updated_at: productWithRelations?.updated_at
          },
          company: productWithRelations?.company,
          category: productWithRelations?.category,
          taxes: productWithRelations?.product_taxes.map(pt => ({
            id_product_tax: pt.id_product_tax,
            tax_rate_id: pt.tax_rate_id,
            override_mode: pt.override_mode,
            override_percent: pt.override_percent,
            override_specific: pt.override_specific,
            is_default: pt.is_default,
            sort_order: pt.sort_order,
            tax_rate: {
              id_tax_rate: pt.tax_rate.id_tax_rate,
              code_percentage: pt.tax_rate.code_percentage,
              calc_mode: pt.tax_rate.calc_mode,
              percent_value: pt.tax_rate.percent_value,
              description: pt.tax_rate.description,
              tax_type: pt.tax_rate.tax_type
            }
          }))
        }
      });

    } catch (error: any) {
      console.error('❌ Error en ProductController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * PUT /api/products/:id
   * Actualizar un producto existente y sus impuestos
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Validar que el body sea JSON válido
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({
          success: false,
          message: 'El cuerpo de la petición debe ser un JSON válido'
        });
        return;
      }

      const {
        // Datos del producto (todos opcionales)
        category_id,
        main_code,
        auxiliary_code,
        name,
        description,
        unit_measure,
        current_price,
        cost_price,
        stock_quantity,
        min_stock,
        max_stock,
        has_iva,
        iva_percentage,
        has_ice,
        ice_percentage,
        is_active,
        // Datos de impuestos
        taxes
      } = req.body;

      console.log(`🔄 Actualizando producto con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el producto exista
      const existingProduct = await this.prisma.product.findUnique({
        where: { id_product: id }
      });

      if (!existingProduct) {
        res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
        return;
      }

      // Verificar que la categoría exista si se proporciona
      if (category_id) {
        const category = await this.prisma.productCategory.findUnique({
          where: { id_category: category_id }
        });

        if (!category) {
          res.status(404).json({
            success: false,
            message: 'La categoría especificada no existe'
          });
          return;
        }
      }

      // Verificar unicidad del código principal si se cambia
      if (main_code && main_code !== existingProduct.main_code) {
        const duplicateProduct = await this.prisma.product.findFirst({
          where: {
            company_id: existingProduct.company_id,
            main_code,
            NOT: { id_product: id }
          }
        });

        if (duplicateProduct) {
          res.status(409).json({
            success: false,
            message: 'Ya existe un producto con ese código principal en esta compañía'
          });
          return;
        }
      }

      // Preparar datos para actualización del producto
      const updateData: any = {};
      
      if (category_id !== undefined) updateData.category_id = category_id;
      if (main_code !== undefined) updateData.main_code = main_code;
      if (auxiliary_code !== undefined) updateData.auxiliary_code = auxiliary_code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (unit_measure !== undefined) updateData.unit_measure = unit_measure;
      if (current_price !== undefined) updateData.current_price = current_price;
      if (cost_price !== undefined) updateData.cost_price = cost_price;
      if (stock_quantity !== undefined) updateData.stock_quantity = stock_quantity;
      if (min_stock !== undefined) updateData.min_stock = min_stock;
      if (max_stock !== undefined) updateData.max_stock = max_stock;
      if (has_iva !== undefined) updateData.has_iva = has_iva;
      if (iva_percentage !== undefined) updateData.iva_percentage = iva_percentage;
      if (has_ice !== undefined) updateData.has_ice = has_ice;
      if (ice_percentage !== undefined) updateData.ice_percentage = ice_percentage;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0 && (!taxes || taxes.length === 0)) {
        res.status(400).json({
          success: false,
          message: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar producto y sus impuestos en una transacción
      const result = await this.prisma.$transaction(async (tx) => {
        let updatedProduct = existingProduct;

        // Actualizar producto si hay datos
        if (Object.keys(updateData).length > 0) {
          updatedProduct = await tx.product.update({
            where: { id_product: id },
            data: updateData
          });

          // Crear historial de precios si cambió el precio
          if (current_price !== undefined && current_price !== existingProduct.current_price) {
            await tx.productPriceHistory.create({
              data: {
                product_id: id,
                old_price: existingProduct.current_price,
                new_price: current_price,
                old_cost: existingProduct.cost_price,
                new_cost: cost_price !== undefined ? cost_price : existingProduct.cost_price,
                reason: 'Actualización de precio del producto'
              }
            });
          }
        }

        // Actualizar impuestos si se proporcionan
        let productTaxes = [];
        if (taxes && Array.isArray(taxes)) {
          // Eliminar impuestos existentes
          await tx.productTax.deleteMany({
            where: { product_id: id }
          });

          // Crear nuevos impuestos
          for (const tax of taxes) {
            // Verificar que la tasa de impuesto exista
            const taxRate = await tx.taxRate.findUnique({
              where: { id_tax_rate: tax.tax_rate_id }
            });

            if (!taxRate) {
              throw new Error(`La tasa de impuesto ${tax.tax_rate_id} no existe`);
            }

            const productTax = await tx.productTax.create({
              data: {
                product_id: id,
                tax_rate_id: tax.tax_rate_id,
                override_mode: tax.override_mode || null,
                override_percent: tax.override_percent || null,
                override_specific: tax.override_specific || null,
                is_default: tax.is_default !== undefined ? tax.is_default : true,
                sort_order: tax.sort_order || 0
              }
            });

            productTaxes.push(productTax);
          }
        }

        return { updatedProduct, productTaxes };
      });

      console.log('✅ Producto actualizado exitosamente:', result.updatedProduct.id_product);

      // Obtener datos completos del producto con relaciones
      const productWithRelations = await this.prisma.product.findUnique({
        where: { id_product: id },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          category: {
            select: {
              id_category: true,
              name: true,
              description: true
            }
          },
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: {
                    select: {
                      id_tax_type: true,
                      code: true,
                      name: true
                    }
                  }
                }
              }
            },
            orderBy: { sort_order: 'asc' }
          }
        }
      });

      res.json({
        code: "200",
        success: true,
        message: 'Producto actualizado exitosamente',
        data: {
          product: {
            id_product: productWithRelations?.id_product,
            company_id: productWithRelations?.company_id,
            category_id: productWithRelations?.category_id,
            main_code: productWithRelations?.main_code,
            auxiliary_code: productWithRelations?.auxiliary_code,
            name: productWithRelations?.name,
            description: productWithRelations?.description,
            unit_measure: productWithRelations?.unit_measure,
            current_price: productWithRelations?.current_price,
            cost_price: productWithRelations?.cost_price,
            stock_quantity: productWithRelations?.stock_quantity,
            min_stock: productWithRelations?.min_stock,
            max_stock: productWithRelations?.max_stock,
            has_iva: productWithRelations?.has_iva,
            iva_percentage: productWithRelations?.iva_percentage,
            has_ice: productWithRelations?.has_ice,
            ice_percentage: productWithRelations?.ice_percentage,
            is_active: productWithRelations?.is_active,
            created_at: productWithRelations?.created_at,
            updated_at: productWithRelations?.updated_at
          },
          company: productWithRelations?.company,
          category: productWithRelations?.category,
          taxes: productWithRelations?.product_taxes.map(pt => ({
            id_product_tax: pt.id_product_tax,
            tax_rate_id: pt.tax_rate_id,
            override_mode: pt.override_mode,
            override_percent: pt.override_percent,
            override_specific: pt.override_specific,
            is_default: pt.is_default,
            sort_order: pt.sort_order,
            tax_rate: {
              id_tax_rate: pt.tax_rate.id_tax_rate,
              code_percentage: pt.tax_rate.code_percentage,
              calc_mode: pt.tax_rate.calc_mode,
              percent_value: pt.tax_rate.percent_value,
              description: pt.tax_rate.description,
              tax_type: pt.tax_rate.tax_type
            }
          }))
        }
      });

    } catch (error: any) {
      console.error('❌ Error en ProductController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/products/:companyId/:mainCode
   * Obtener un producto por compañía y código principal
   */
  async getByCompanyAndCode(req: Request, res: Response): Promise<void> {
    try {
      const { companyId, mainCode } = req.params;
      
      console.log(`🔍 Buscando producto por compañía: ${companyId} y código: ${mainCode}`);

      const product = await this.prisma.product.findFirst({
        where: {
          company_id: companyId,
          main_code: mainCode
        },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          category: {
            select: {
              id_category: true,
              name: true,
              description: true
            }
          },
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: {
                    select: {
                      id_tax_type: true,
                      code: true,
                      name: true
                    }
                  }
                }
              }
            },
            orderBy: { sort_order: 'asc' }
          }
        }
      });

      if (!product) {
        res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: {
          product: {
            id_product: product.id_product,
            company_id: product.company_id,
            category_id: product.category_id,
            main_code: product.main_code,
            auxiliary_code: product.auxiliary_code,
            name: product.name,
            description: product.description,
            unit_measure: product.unit_measure,
            current_price: product.current_price,
            cost_price: product.cost_price,
            stock_quantity: product.stock_quantity,
            min_stock: product.min_stock,
            max_stock: product.max_stock,
            has_iva: product.has_iva,
            iva_percentage: product.iva_percentage,
            has_ice: product.has_ice,
            ice_percentage: product.ice_percentage,
            is_active: product.is_active,
            created_at: product.created_at,
            updated_at: product.updated_at
          },
          company: product.company,
          category: product.category,
          taxes: product.product_taxes.map(pt => ({
            id_product_tax: pt.id_product_tax,
            tax_rate_id: pt.tax_rate_id,
            override_mode: pt.override_mode,
            override_percent: pt.override_percent,
            override_specific: pt.override_specific,
            is_default: pt.is_default,
            sort_order: pt.sort_order,
            tax_rate: {
              id_tax_rate: pt.tax_rate.id_tax_rate,
              code_percentage: pt.tax_rate.code_percentage,
              calc_mode: pt.tax_rate.calc_mode,
              percent_value: pt.tax_rate.percent_value,
              description: pt.tax_rate.description,
              tax_type: pt.tax_rate.tax_type
            }
          }))
        }
      });

    } catch (error: any) {
      console.error('❌ Error en ProductController.getByCompanyAndCode:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/products/company/:companyId
   * Obtener todos los productos de una compañía
   */
  async getByCompany(req: Request, res: Response): Promise<void> {
    try {
      const { companyId } = req.params;
      const { isActive } = req.query;
      
      console.log(`🔍 Obteniendo productos de la compañía: ${companyId}`);
      console.log('📝 Filtros:', { isActive });

      // Construir filtros
      const where: any = {
        company_id: companyId
      };
      
      if (isActive !== undefined) {
        where.is_active = isActive === 'true';
      }

      const products = await this.prisma.product.findMany({
        where,
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          category: {
            select: {
              id_category: true,
              name: true,
              description: true
            }
          },
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: {
                    select: {
                      id_tax_type: true,
                      code: true,
                      name: true
                    }
                  }
                }
              }
            },
            orderBy: { sort_order: 'asc' }
          }
        },
        orderBy: [
          { main_code: 'asc' },
          { name: 'asc' }
        ]
      });

      console.log(`   📊 Productos encontrados: ${products.length}`);

      res.json({
        code: "200",
        success: true,
        data: products.map(product => ({
          product: {
            id_product: product.id_product,
            company_id: product.company_id,
            category_id: product.category_id,
            main_code: product.main_code,
            auxiliary_code: product.auxiliary_code,
            name: product.name,
            description: product.description,
            unit_measure: product.unit_measure,
            current_price: product.current_price,
            cost_price: product.cost_price,
            stock_quantity: product.stock_quantity,
            min_stock: product.min_stock,
            max_stock: product.max_stock,
            has_iva: product.has_iva,
            iva_percentage: product.iva_percentage,
            has_ice: product.has_ice,
            ice_percentage: product.ice_percentage,
            is_active: product.is_active,
            created_at: product.created_at,
            updated_at: product.updated_at
          },
          company: product.company,
          category: product.category,
          taxes: product.product_taxes.map(pt => ({
            id_product_tax: pt.id_product_tax,
            tax_rate_id: pt.tax_rate_id,
            override_mode: pt.override_mode,
            override_percent: pt.override_percent,
            override_specific: pt.override_specific,
            is_default: pt.is_default,
            sort_order: pt.sort_order,
            tax_rate: {
              id_tax_rate: pt.tax_rate.id_tax_rate,
              code_percentage: pt.tax_rate.code_percentage,
              calc_mode: pt.tax_rate.calc_mode,
              percent_value: pt.tax_rate.percent_value,
              description: pt.tax_rate.description,
              tax_type: pt.tax_rate.tax_type
            }
          }))
        }))
      });

    } catch (error: any) {
      console.error('❌ Error en ProductController.getByCompany:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/products/:id
   * Obtener un producto por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando producto con ID: ${id}`);

      const product = await this.prisma.product.findUnique({
        where: { id_product: id },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          category: {
            select: {
              id_category: true,
              name: true,
              description: true
            }
          },
          product_taxes: {
            include: {
              tax_rate: {
                include: {
                  tax_type: {
                    select: {
                      id_tax_type: true,
                      code: true,
                      name: true
                    }
                  }
                }
              }
            },
            orderBy: { sort_order: 'asc' }
          }
        }
      });

      if (!product) {
        res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: {
          product: {
            id_product: product.id_product,
            company_id: product.company_id,
            category_id: product.category_id,
            main_code: product.main_code,
            auxiliary_code: product.auxiliary_code,
            name: product.name,
            description: product.description,
            unit_measure: product.unit_measure,
            current_price: product.current_price,
            cost_price: product.cost_price,
            stock_quantity: product.stock_quantity,
            min_stock: product.min_stock,
            max_stock: product.max_stock,
            has_iva: product.has_iva,
            iva_percentage: product.iva_percentage,
            has_ice: product.has_ice,
            ice_percentage: product.ice_percentage,
            is_active: product.is_active,
            created_at: product.created_at,
            updated_at: product.updated_at
          },
          company: product.company,
          category: product.category,
          taxes: product.product_taxes.map(pt => ({
            id_product_tax: pt.id_product_tax,
            tax_rate_id: pt.tax_rate_id,
            override_mode: pt.override_mode,
            override_percent: pt.override_percent,
            override_specific: pt.override_specific,
            is_default: pt.is_default,
            sort_order: pt.sort_order,
            tax_rate: {
              id_tax_rate: pt.tax_rate.id_tax_rate,
              code_percentage: pt.tax_rate.code_percentage,
              calc_mode: pt.tax_rate.calc_mode,
              percent_value: pt.tax_rate.percent_value,
              description: pt.tax_rate.description,
              tax_type: pt.tax_rate.tax_type
            }
          }))
        }
      });

    } catch (error: any) {
      console.error('❌ Error en ProductController.getById:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/products/health
   * Health check del servicio de productos
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de productos operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        create: 'POST /api/products',
        update: 'PUT /api/products/:id',
        getByCompanyAndCode: 'GET /api/products/:companyId/:mainCode',
        getByCompany: 'GET /api/products/company/:companyId',
        getById: 'GET /api/products/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupProductRoutes(router: any): void {
  const controller = new ProductController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/products/health', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas de productos
  router.post('/api/products', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.create(req, res));
  router.put('/api/products/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.update(req, res));
  
  // Rutas GET (orden específico para evitar conflictos)
  router.get('/api/products/company/:companyId', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getByCompany(req, res));
  router.get('/api/products/:companyId/:mainCode', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getByCompanyAndCode(req, res));
  router.get('/api/products/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
}