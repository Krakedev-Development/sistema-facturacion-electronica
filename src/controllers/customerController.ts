import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

export class CustomerController {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * POST /api/customers
   * Crear un nuevo cliente
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const {
        company_id,
        identification_type_id,
        identification,
        business_name,
        commercial_name,
        email,
        phone_number,
        mobile_number,
        address,
        city_id,
        tax_payer_type_id,
        is_special_contributor
      } = req.body;

      console.log('🆕 Creando nuevo cliente...');
      console.log('📝 Datos recibidos:', { company_id, identification, business_name });

      // Validaciones obligatorias
      if (!company_id) {
        res.status(400).json({
          success: false,
          message: 'El ID de la compañía es obligatorio'
        });
        return;
      }

      if (!identification) {
        res.status(400).json({
          success: false,
          message: 'La identificación es obligatoria'
        });
        return;
      }

      if (!business_name) {
        res.status(400).json({
          success: false,
          message: 'El nombre de la empresa es obligatorio'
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

      // Verificar que el tipo de identificación exista si se proporciona
      if (identification_type_id) {
        const identificationType = await this.prisma.identificationType.findUnique({
          where: { id_identification_type: identification_type_id }
        });

        if (!identificationType) {
          res.status(404).json({
            success: false,
            message: 'El tipo de identificación especificado no existe'
          });
          return;
        }
      }

      // Verificar que la ciudad exista si se proporciona
      if (city_id) {
        const city = await this.prisma.city.findUnique({
          where: { id_city: city_id }
        });

        if (!city) {
          res.status(404).json({
            success: false,
            message: 'La ciudad especificada no existe'
          });
          return;
        }
      }

      // Verificar que el tipo de contribuyente exista si se proporciona
      if (tax_payer_type_id) {
        const taxPayerType = await this.prisma.taxPayerType.findUnique({
          where: { id_tax_payer_type: tax_payer_type_id }
        });

        if (!taxPayerType) {
          res.status(404).json({
            success: false,
            message: 'El tipo de contribuyente especificado no existe'
          });
          return;
        }
      }

      // Verificar unicidad de identificación dentro de la compañía
      const existingCustomer = await this.prisma.customer.findFirst({
        where: {
          company_id,
          identification
        }
      });

      if (existingCustomer) {
        res.status(409).json({
          success: false,
          message: 'Ya existe un cliente con esa identificación en esta compañía'
        });
        return;
      }

      // Crear cliente
      const customer = await this.prisma.customer.create({
        data: {
          company_id,
          identification_type_id: identification_type_id || null,
          identification,
          business_name,
          commercial_name: commercial_name || null,
          email: email || null,
          phone_number: phone_number || null,
          mobile_number: mobile_number || null,
          address: address || null,
          city_id: city_id || null,
          tax_payer_type_id: tax_payer_type_id || null,
          is_special_contributor: is_special_contributor || false
        },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        }
      });

      console.log('✅ Cliente creado exitosamente:', customer.id_customer);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Cliente creado exitosamente',
        data: {
          id_customer: customer.id_customer,
          company_id: customer.company_id,
          identification_type_id: customer.identification_type_id,
          identification: customer.identification,
          business_name: customer.business_name,
          commercial_name: customer.commercial_name,
          email: customer.email,
          phone_number: customer.phone_number,
          mobile_number: customer.mobile_number,
          address: customer.address,
          city_id: customer.city_id,
          tax_payer_type_id: customer.tax_payer_type_id,
          is_special_contributor: customer.is_special_contributor,
          is_active: customer.is_active,
          created_at: customer.created_at,
          updated_at: customer.updated_at,
          company: customer.company,
          city: customer.city,
          identification_type: customer.identification_type,
          tax_payer_type: customer.tax_payer_type
        }
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.create:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * PUT /api/customers/:id
   * Actualizar un cliente existente
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        identification_type_id,
        identification,
        business_name,
        commercial_name,
        email,
        phone_number,
        mobile_number,
        address,
        city_id,
        tax_payer_type_id,
        is_special_contributor,
        is_active
      } = req.body;

      console.log(`🔄 Actualizando cliente con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el cliente exista
      const existingCustomer = await this.prisma.customer.findUnique({
        where: { id_customer: id }
      });

      if (!existingCustomer) {
        res.status(404).json({
          success: false,
          message: 'Cliente no encontrado'
        });
        return;
      }

      // Verificar que el tipo de identificación exista si se proporciona
      if (identification_type_id) {
        const identificationType = await this.prisma.identificationType.findUnique({
          where: { id_identification_type: identification_type_id }
        });

        if (!identificationType) {
          res.status(404).json({
            success: false,
            message: 'El tipo de identificación especificado no existe'
          });
          return;
        }
      }

      // Verificar que la ciudad exista si se proporciona
      if (city_id) {
        const city = await this.prisma.city.findUnique({
          where: { id_city: city_id }
        });

        if (!city) {
          res.status(404).json({
            success: false,
            message: 'La ciudad especificada no existe'
          });
          return;
        }
      }

      // Verificar que el tipo de contribuyente exista si se proporciona
      if (tax_payer_type_id) {
        const taxPayerType = await this.prisma.taxPayerType.findUnique({
          where: { id_tax_payer_type: tax_payer_type_id }
        });

        if (!taxPayerType) {
          res.status(404).json({
            success: false,
            message: 'El tipo de contribuyente especificado no existe'
          });
          return;
        }
      }

      // Verificar unicidad de identificación si se cambia
      if (identification && identification !== existingCustomer.identification) {
        const duplicateCustomer = await this.prisma.customer.findFirst({
          where: {
            company_id: existingCustomer.company_id,
            identification,
            NOT: { id_customer: id }
          }
        });

        if (duplicateCustomer) {
          res.status(409).json({
            success: false,
            message: 'Ya existe un cliente con esa identificación en esta compañía'
          });
          return;
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (identification_type_id !== undefined) updateData.identification_type_id = identification_type_id;
      if (identification !== undefined) updateData.identification = identification;
      if (business_name !== undefined) updateData.business_name = business_name;
      if (commercial_name !== undefined) updateData.commercial_name = commercial_name;
      if (email !== undefined) updateData.email = email;
      if (phone_number !== undefined) updateData.phone_number = phone_number;
      if (mobile_number !== undefined) updateData.mobile_number = mobile_number;
      if (address !== undefined) updateData.address = address;
      if (city_id !== undefined) updateData.city_id = city_id;
      if (tax_payer_type_id !== undefined) updateData.tax_payer_type_id = tax_payer_type_id;
      if (is_special_contributor !== undefined) updateData.is_special_contributor = is_special_contributor;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar cliente
      const updatedCustomer = await this.prisma.customer.update({
        where: { id_customer: id },
        data: updateData,
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        }
      });

      console.log('✅ Cliente actualizado exitosamente:', updatedCustomer.id_customer);

      res.json({
        code: "200",
        success: true,
        message: 'Cliente actualizado exitosamente',
        data: {
          id_customer: updatedCustomer.id_customer,
          company_id: updatedCustomer.company_id,
          identification_type_id: updatedCustomer.identification_type_id,
          identification: updatedCustomer.identification,
          business_name: updatedCustomer.business_name,
          commercial_name: updatedCustomer.commercial_name,
          email: updatedCustomer.email,
          phone_number: updatedCustomer.phone_number,
          mobile_number: updatedCustomer.mobile_number,
          address: updatedCustomer.address,
          city_id: updatedCustomer.city_id,
          tax_payer_type_id: updatedCustomer.tax_payer_type_id,
          is_special_contributor: updatedCustomer.is_special_contributor,
          is_active: updatedCustomer.is_active,
          created_at: updatedCustomer.created_at,
          updated_at: updatedCustomer.updated_at,
          company: updatedCustomer.company,
          city: updatedCustomer.city,
          identification_type: updatedCustomer.identification_type,
          tax_payer_type: updatedCustomer.tax_payer_type
        }
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.update:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/customers/:companyId/:identification
   * Obtener cliente por compañía e identificación
   */
  async getByCompanyAndIdentification(req: Request, res: Response): Promise<void> {
    try {
      const { companyId, identification } = req.params;
      
      console.log(`🔍 Buscando cliente por compañía: ${companyId} e identificación: ${identification}`);

      const customer = await this.prisma.customer.findFirst({
        where: {
          company_id: companyId,
          identification
        },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        }
      });

      if (!customer) {
        res.status(404).json({
          success: false,
          message: 'Cliente no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: customer
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.getByCompanyAndIdentification:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/customers/search/:identification
   * Buscar cliente por identificación
   */
  async searchByIdentification(req: Request, res: Response): Promise<void> {
    try {
      const { identification } = req.params;
      const { isActive } = req.query;
      
      console.log(`🔍 Buscando cliente por identificación: ${identification}`);

      const where: any = { identification };
      
      if (isActive !== undefined) {
        where.is_active = isActive === 'true';
      }

      const customers = await this.prisma.customer.findMany({
        where,
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        }
      });

      res.json({
        code: "200",
        success: true,
        data: customers
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.searchByIdentification:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/customers/:id
   * Obtener cliente por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      console.log(`🔍 Buscando cliente por ID: ${id}`);

      const customer = await this.prisma.customer.findUnique({
        where: { id_customer: id },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        }
      });

      if (!customer) {
        res.status(404).json({
          success: false,
          message: 'Cliente no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: customer
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.getById:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/customers/company/:companyId
   * Listar clientes por compañía
   */
  async getByCompany(req: Request, res: Response): Promise<void> {
    try {
      const { companyId } = req.params;
      const { isActive } = req.query;
      
      console.log(`🔍 Listando clientes por compañía: ${companyId}`);

      const where: any = { company_id: companyId };
      
      if (isActive !== undefined) {
        where.is_active = isActive === 'true';
      }

      const customers = await this.prisma.customer.findMany({
        where,
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          },
          tax_payer_type: {
            select: {
              id_tax_payer_type: true,
              code: true,
              name: true
            }
          }
        },
        orderBy: { business_name: 'asc' }
      });

      res.json({
        code: "200",
        success: true,
        data: customers
      });

    } catch (error: any) {
      console.error('❌ Error en CustomerController.getByCompany:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/customers/health
   * Health check del servicio de clientes
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de clientes operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getByCompanyAndIdentification: 'GET /api/customers/:companyId/:identification',
        searchByIdentification: 'GET /api/customers/search/:identification',
        getById: 'GET /api/customers/:id',
        getByCompany: 'GET /api/customers/company/:companyId',
        create: 'POST /api/customers',
        update: 'PUT /api/customers/:id'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupCustomerRoutes(router: any): void {
  const controller = new CustomerController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/customers/health', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res));

  // Rutas GET (en orden específico para evitar conflictos)
  router.get('/api/customers/company/:companyId', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getByCompany(req, res));
  router.get('/api/customers/search/:identification', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.searchByIdentification(req, res));
  router.get('/api/customers/:companyId/:identification', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getByCompanyAndIdentification(req, res));
  router.get('/api/customers/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));

  // Rutas POST y PUT
  router.post('/api/customers', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.create(req, res));
  router.put('/api/customers/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.update(req, res));
}

