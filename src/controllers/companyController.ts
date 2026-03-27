import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthService } from '../services/authService';
import { UserRole } from '../enums/user-roles.enum';
import { requireRoles, requireAuth } from '../middleware/roleAuthMiddleware';

const prisma = new PrismaClient();
const authService = new AuthService();

export class CompanyController {
  
  /**
   * POST /api/companies
   * Crea una nueva compañía y un usuario relacionado
   * Solo Administradores y Super Administradores pueden crear compañías
   */
  async create(req: Request, res: Response) {
    try {
      const {
        // Datos de la compañía
        ruc,
        business_name,
        commercial_name,
        legal_representative,
        matrix_address,
        city_id,
        environment_id,
        identification_type_id,
        required_accounting,
        phone_number,
        email,
        website,
        // Datos del usuario
        user_full_name,
        user_email,
        user_identification,
        user_phone_number,
        role_id
      } = req.body;

      // Validaciones básicas de la compañía
      if (!ruc) {
        return res.status(400).json({
          success: false,
          message: 'El RUC es requerido'
        });
      }

      if (!business_name) {
        return res.status(400).json({
          success: false,
          message: 'La razón social es requerida'
        });
      }

      if (!commercial_name) {
        return res.status(400).json({
          success: false,
          message: 'El nombre comercial es requerido'
        });
      }

      if (!legal_representative) {
        return res.status(400).json({
          success: false,
          message: 'El representante legal es requerido'
        });
      }

      if (!matrix_address) {
        return res.status(400).json({
          success: false,
          message: 'La dirección matriz es requerida'
        });
      }

      if (!city_id) {
        return res.status(400).json({
          success: false,
          message: 'El ID de la ciudad es requerido'
        });
      }

      // Validaciones del usuario
      if (!user_full_name) {
        return res.status(400).json({
          success: false,
          message: 'El nombre completo del usuario es requerido'
        });
      }

      if (!user_email) {
        return res.status(400).json({
          success: false,
          message: 'El email del usuario es requerido'
        });
      }

      if (!user_identification) {
        return res.status(400).json({
          success: false,
          message: 'La identificación del usuario es requerida'
        });
      }

      if (!role_id) {
        return res.status(400).json({
          success: false,
          message: 'El ID del rol es requerido'
        });
      }

      // Verificar que el RUC no exista
      const existingCompany = await prisma.company.findUnique({
        where: { ruc }
      });

      if (existingCompany) {
        return res.status(409).json({
          success: false,
          message: 'Ya existe una compañía con ese RUC'
        });
      }

      // Verificar que el email del usuario no exista
      const existingUser = await prisma.user.findUnique({
        where: { email: user_email }
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'Ya existe un usuario con ese email'
        });
      }

      // Verificar que el rol exista
      const role = await prisma.role.findUnique({
        where: { id_role: role_id }
      });

      if (!role) {
        return res.status(404).json({
          success: false,
          message: 'El rol especificado no existe'
        });
      }

      // Verificar que la ciudad exista
      const city = await prisma.city.findUnique({
        where: { id_city: city_id }
      });

      if (!city) {
        return res.status(404).json({
          success: false,
          message: 'La ciudad especificada no existe'
        });
      }

      // Verificar environment si se proporciona
      if (environment_id) {
        const environment = await prisma.environment.findUnique({
          where: { id_environment: environment_id }
        });

        if (!environment) {
          return res.status(404).json({
            success: false,
            message: 'El ambiente especificado no existe'
          });
        }
      }

      // Verificar identification_type si se proporciona
      if (identification_type_id) {
        const identificationType = await prisma.identificationType.findUnique({
          where: { id_identification_type: identification_type_id }
        });

        if (!identificationType) {
          return res.status(404).json({
            success: false,
            message: 'El tipo de identificación especificado no existe'
          });
        }
      }

      console.log('📋 Creando nueva compañía y usuario:', business_name);

      // Crear compañía y usuario en una transacción
      const result = await prisma.$transaction(async (tx) => {
        // Crear compañía
        const company = await tx.company.create({
          data: {
            ruc,
            business_name,
            commercial_name,
            legal_representative,
            matrix_address,
            city_id,
            environment_id: environment_id || null,
            identification_type_id: identification_type_id || null,
            required_accounting: required_accounting || false,
            phone_number: phone_number || null,
            email: email || null,
            website: website || null
          }
        });

        // Crear usuario relacionado directamente en la transacción
        const passwordHash = await authService.hashPassword(user_identification);
        
        const user = await tx.user.create({
          data: {
            company_id: company.id_company,
            role_id: role_id,
            full_name: user_full_name,
            email: user_email,
            identification: user_identification,
            phone_number: user_phone_number || null,
            password_hash: passwordHash,
            is_active: true
          }
        });

        return { company, user };
      });

      console.log('✅ Compañía y usuario creados exitosamente:', result.company.id_company);

      // Obtener datos completos de la compañía con relaciones
      const companyWithRelations = await prisma.company.findUnique({
        where: { id_company: result.company.id_company },
        include: {
          city: true,
          environment: true,
          identification_type: true
        }
      });

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Compañía y usuario creados exitosamente',
        data: {
          company: {
            id_company: companyWithRelations?.id_company,
            ruc: companyWithRelations?.ruc,
            business_name: companyWithRelations?.business_name,
            commercial_name: companyWithRelations?.commercial_name,
            legal_representative: companyWithRelations?.legal_representative,
            matrix_address: companyWithRelations?.matrix_address,
            city: companyWithRelations?.city ? {
              id_city: companyWithRelations.city.id_city,
              name: companyWithRelations.city.name
            } : null,
            environment: companyWithRelations?.environment ? {
              id_environment: companyWithRelations.environment.id_environment,
              code: companyWithRelations.environment.code,
              name: companyWithRelations.environment.name
            } : null,
            identification_type: companyWithRelations?.identification_type ? {
              id_identification_type: companyWithRelations.identification_type.id_identification_type,
              code: companyWithRelations.identification_type.code,
              name: companyWithRelations.identification_type.name
            } : null,
            required_accounting: companyWithRelations?.required_accounting,
            phone_number: companyWithRelations?.phone_number,
            email: companyWithRelations?.email,
            website: companyWithRelations?.website,
            is_active: companyWithRelations?.is_active,
            created_at: companyWithRelations?.created_at,
            updated_at: companyWithRelations?.updated_at
          },
          user: {
            id_user: result.user.id_user,
            full_name: result.user.full_name,
            email: result.user.email,
            identification: result.user.identification,
            phone_number: result.user.phone_number,
            is_active: result.user.is_active,
            created_at: result.user.created_at
          }
        }
      });

    } catch (error) {
      console.error('❌ Error en CompanyController.create:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/companies
   * Lista todas las compañías con paginación y búsqueda
   */
  async list(req: Request, res: Response) {
    try {
      const { page = '1', limit = '10', search, is_active } = req.query;
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const offset = (pageNum - 1) * limitNum;

      // Construir filtros
      const where: any = {};
      
      if (search) {
        where.OR = [
          { business_name: { contains: search as string, mode: 'insensitive' } },
          { ruc: { contains: search as string, mode: 'insensitive' } },
          { commercial_name: { contains: search as string, mode: 'insensitive' } }
        ];
      }
      
      if (is_active !== undefined) {
        where.is_active = is_active === 'true';
      }

      // Obtener total de registros
      const total = await prisma.company.count({ where });

      const companies = await prisma.company.findMany({
        where,
        select: {
          id_company: true,
          ruc: true,
          business_name: true,
          commercial_name: true,
          legal_representative: true,
          matrix_address: true,
          required_accounting: true,
          phone_number: true,
          email: true,
          website: true,
          is_active: true,
          city: {
            select: {
              id_city: true,
              name: true
            }
          },
          environment: {
            select: {
              id_environment: true,
              code: true,
              name: true
            }
          },
          identification_type: {
            select: {
              id_identification_type: true,
              code: true,
              name: true
            }
          }
        },
        orderBy: {
          business_name: 'asc'
        },
        skip: offset,
        take: limitNum
      });

      // Transformar datos para estructura plana
      const transformedCompanies = companies.map(company => {
        const result: any = {
          id_company: company.id_company,
          ruc: company.ruc,
          business_name: company.business_name,
          commercial_name: company.commercial_name,
          legal_representative: company.legal_representative,
          matrix_address: company.matrix_address,
          required_accounting: company.required_accounting,
          phone_number: company.phone_number,
          email: company.email,
          website: company.website,
          is_active: company.is_active,
          id_city: company.city ? company.city.id_city : null,
          city_name: company.city ? company.city.name : null,
          id_environment: company.environment ? company.environment.id_environment : null,
          environment_code: company.environment ? company.environment.code : null,
          environment_name: company.environment ? company.environment.name : null,
          id_identification_type: company.identification_type ? company.identification_type.id_identification_type : null,
          identification_type_code: company.identification_type ? company.identification_type.code : null,
          identification_type_name: company.identification_type ? company.identification_type.name : null
        };

        return result;
      });

      const totalPages = Math.ceil(total / limitNum);

      res.json({
        code: "200",
        success: true,
        message: 'Compañías obtenidas exitosamente',
        data: {
          companies: transformedCompanies,
          pagination: {
            current_page: pageNum,
            total_pages: totalPages,
            total_items: total,
            items_per_page: limitNum,
            has_next: pageNum < totalPages,
            has_prev: pageNum > 1
          }
        }
      });

    } catch (error) {
      console.error('❌ Error en CompanyController.list:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/companies/:id
   * Obtiene una compañía por ID
   */
  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const company = await prisma.company.findUnique({
        where: { id_company: id },
        include: {
          city: true,
          environment: true,
          identification_type: true,
          establishments: {
            include: {
              emission_points: true
            }
          },
          _count: {
            select: {
              users: true,
              products: true,
              customers: true,
              invoices: true
            }
          }
        }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Compañía no encontrada'
        });
      }

      res.json({
        code: "200",
        success: true,
        message: 'Compañía obtenida exitosamente',
        data: company
      });

    } catch (error) {
      console.error('❌ Error en CompanyController.getById:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * PUT /api/companies/:id
   * Actualiza una compañía existente
   */
  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const {
        // Datos de la compañía (todos opcionales)
        ruc,
        business_name,
        commercial_name,
        legal_representative,
        matrix_address,
        city_id,
        environment_id,
        identification_type_id,
        required_accounting,
        phone_number,
        email,
        website,
        is_active
      } = req.body;

      console.log(`🔄 Actualizando compañía con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que la compañía exista
      const existingCompany = await prisma.company.findUnique({
        where: { id_company: id }
      });

      if (!existingCompany) {
        return res.status(404).json({
          success: false,
          message: 'Compañía no encontrada'
        });
      }

      // Validar unicidad del RUC si se intenta cambiar
      if (ruc && ruc !== existingCompany.ruc) {
        const duplicateRuc = await prisma.company.findUnique({
          where: { ruc }
        });

        if (duplicateRuc) {
          return res.status(409).json({
            success: false,
            message: 'Ya existe una compañía con ese RUC'
          });
        }
      }

      // Verificar que la ciudad exista si se proporciona
      if (city_id) {
        const city = await prisma.city.findUnique({
          where: { id_city: city_id }
        });

        if (!city) {
          return res.status(404).json({
            success: false,
            message: 'La ciudad especificada no existe'
          });
        }
      }

      // Verificar environment si se proporciona
      if (environment_id) {
        const environment = await prisma.environment.findUnique({
          where: { id_environment: environment_id }
        });

        if (!environment) {
          return res.status(404).json({
            success: false,
            message: 'El ambiente especificado no existe'
          });
        }
      }

      // Verificar identification_type si se proporciona
      if (identification_type_id) {
        const identificationType = await prisma.identificationType.findUnique({
          where: { id_identification_type: identification_type_id }
        });

        if (!identificationType) {
          return res.status(404).json({
            success: false,
            message: 'El tipo de identificación especificado no existe'
          });
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (ruc !== undefined) updateData.ruc = ruc;
      if (business_name !== undefined) updateData.business_name = business_name;
      if (commercial_name !== undefined) updateData.commercial_name = commercial_name;
      if (legal_representative !== undefined) updateData.legal_representative = legal_representative;
      if (matrix_address !== undefined) updateData.matrix_address = matrix_address;
      if (city_id !== undefined) updateData.city_id = city_id;
      if (environment_id !== undefined) updateData.environment_id = environment_id;
      if (identification_type_id !== undefined) updateData.identification_type_id = identification_type_id;
      if (required_accounting !== undefined) updateData.required_accounting = required_accounting;
      if (phone_number !== undefined) updateData.phone_number = phone_number;
      if (email !== undefined) updateData.email = email;
      if (website !== undefined) updateData.website = website;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Se requiere al menos un campo para actualizar'
        });
      }

      // Actualizar compañía
      const updatedCompany = await prisma.company.update({
        where: { id_company: id },
        data: updateData,
        include: {
          city: true,
          environment: true,
          identification_type: true
        }
      });

      console.log('✅ Compañía actualizada exitosamente:', updatedCompany.id_company);

      res.json({
        code: "200",
        success: true,
        message: 'Compañía actualizada exitosamente',
        data: {
          id_company: updatedCompany.id_company,
          ruc: updatedCompany.ruc,
          business_name: updatedCompany.business_name,
          commercial_name: updatedCompany.commercial_name,
          legal_representative: updatedCompany.legal_representative,
          matrix_address: updatedCompany.matrix_address,
          city: updatedCompany.city ? {
            id_city: updatedCompany.city.id_city,
            name: updatedCompany.city.name
          } : null,
          environment: updatedCompany.environment ? {
            id_environment: updatedCompany.environment.id_environment,
            code: updatedCompany.environment.code,
            name: updatedCompany.environment.name
          } : null,
          identification_type: updatedCompany.identification_type ? {
            id_identification_type: updatedCompany.identification_type.id_identification_type,
            code: updatedCompany.identification_type.code,
            name: updatedCompany.identification_type.name
          } : null,
          required_accounting: updatedCompany.required_accounting,
          phone_number: updatedCompany.phone_number,
          email: updatedCompany.email,
          website: updatedCompany.website,
          is_active: updatedCompany.is_active,
          created_at: updatedCompany.created_at,
          updated_at: updatedCompany.updated_at
        }
      });

    } catch (error) {
      console.error('❌ Error en CompanyController.update:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * GET /api/companies/ruc/:ruc
   * Obtiene una compañía por RUC
   */
  async getByRuc(req: Request, res: Response) {
    try {
      const { ruc } = req.params;

      const company = await prisma.company.findUnique({
        where: { ruc },
        include: {
          city: true,
          environment: true,
          identification_type: true,
          establishments: {
            include: {
              emission_points: true
            }
          }
        }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          message: 'Compañía no encontrada con ese RUC'
        });
      }

      res.json({
        code: "200",
        success: true,
        message: 'Compañía obtenida exitosamente',
        data: company
      });

    } catch (error) {
      console.error('❌ Error en CompanyController.getByRuc:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

// Función para configurar las rutas
export function setupCompanyRoutes(app: any) {
  const companyController = new CompanyController();

  // Rutas específicas primero
  app.get('/api/companies/ruc/:ruc', requireRoles(UserRole.ADMINISTRADOR), companyController.getByRuc.bind(companyController));
  
  // Rutas generales después
  app.post('/api/companies', requireRoles(UserRole.ADMINISTRADOR), companyController.create.bind(companyController));
  app.get('/api/companies', requireRoles(UserRole.ADMINISTRADOR), companyController.list.bind(companyController));
  app.get('/api/companies/:id', requireRoles(UserRole.ADMINISTRADOR), companyController.getById.bind(companyController));
  app.put('/api/companies/:id', requireRoles(UserRole.ADMINISTRADOR), companyController.update.bind(companyController));

  console.log('✅ Rutas de Company configuradas');
}
