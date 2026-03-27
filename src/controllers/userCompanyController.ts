import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class UserCompanyController {
  
  /**
   * Obtener información de la compañía por identificación de usuario
   * GET /api/user-company/:identification
   */
  async getCompanyByUserIdentification(req: Request, res: Response) {
    try {
      const { identification } = req.params;

      if (!identification) {
        return res.status(400).json({
          success: false,
          message: 'Identificación es requerida'
        });
      }

      console.log(`🔍 Buscando compañía para usuario con identificación: ${identification}`);

      // Buscar usuario por identificación
      const user = await prisma.user.findFirst({
        where: {
          identification: identification,
          is_active: true
        },
        include: {
          company: {
            include: {
              environment: {
                select: {
                  code: true
                }
              },
              identification_type: {
                select: {
                  code: true
                }
              },
              establishments: {
                where: {
                  is_active: true
                },
                select: {
                  id_establishment: true,
                  establishment_number: true,
                  name: true
                },
                orderBy: {
                  establishment_number: 'asc'
                }
              }
            }
          }
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado o inactivo'
        });
      }

      if (!user.company) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no tiene compañía asociada'
        });
      }

      const company = user.company;

      // Validar que tenga al menos un establecimiento
      if (!company.establishments || company.establishments.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'La compañía no tiene establecimientos activos'
        });
      }

      // Obtener el primer establecimiento (matriz o principal)
      const primaryEstablishment = company.establishments[0];

      // Formatear respuesta según el formato solicitado
      const response = {
        establishment_id: primaryEstablishment.id_establishment,
        environmentType: company.environment?.code || "1",
        identification: company.ruc,
        identificationType: company.identification_type?.code || "04",
        socialReason: company.business_name,
        mainAddress: company.matrix_address,
        requiredAccounting: company.required_accounting
      };

      console.log(`✅ Información de compañía encontrada para ${identification}`);
      console.log(`   Empresa: ${company.business_name}`);
      console.log(`   RUC: ${company.ruc}`);
      console.log(`   Establecimiento: ${primaryEstablishment.name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Información de compañía obtenida exitosamente',
        data: response
      });

    } catch (error) {
      console.error('❌ Error en UserCompanyController.getCompanyByUserIdentification:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Obtener información completa de la compañía con todos los establecimientos
   * GET /api/user-company/:identification/full
   */
  async getFullCompanyByUserIdentification(req: Request, res: Response) {
    try {
      const { identification } = req.params;

      if (!identification) {
        return res.status(400).json({
          success: false,
          message: 'Identificación es requerida'
        });
      }

      console.log(`🔍 Buscando información completa de compañía para usuario: ${identification}`);

      // Buscar usuario por identificación
      const user = await prisma.user.findFirst({
        where: {
          identification: identification,
          is_active: true
        },
        include: {
          company: {
            include: {
              environment: {
                select: {
                  code: true,
                  name: true
                }
              },
              identification_type: {
                select: {
                  code: true,
                  name: true
                }
              },
              establishments: {
                where: {
                  is_active: true
                },
                include: {
                  emission_points: {
                    where: {
                      is_active: true
                    },
                    select: {
                      id_emission_point: true,
                      emission_number: true,
                      name: true,
                      current_serial: true
                    }
                  }
                },
                orderBy: {
                  establishment_number: 'asc'
                }
              }
            }
          },
          role: {
            select: {
              name: true,
              code_role: true
            }
          }
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado o inactivo'
        });
      }

      if (!user.company) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no tiene compañía asociada'
        });
      }

      const company = user.company;

      // Formatear respuesta completa
      const response = {
        user: {
          id_user: user.id_user,
          full_name: user.full_name,
          email: user.email,
          identification: user.identification,
          phone_number: user.phone_number,
          role: user.role
        },
        company: {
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
          environment: company.environment,
          identification_type: company.identification_type
        },
        establishments: company.establishments.map(establishment => ({
          id_establishment: establishment.id_establishment,
          establishment_number: establishment.establishment_number,
          name: establishment.name,
          address: establishment.address,
          emission_points: establishment.emission_points
        }))
      };

      console.log(`✅ Información completa obtenida para ${identification}`);
      console.log(`   Empresa: ${company.business_name}`);
      console.log(`   Establecimientos: ${company.establishments.length}`);

      res.json({
        code: "200",
        success: true,
        message: 'Información completa obtenida exitosamente',
        data: response
      });

    } catch (error) {
      console.error('❌ Error en UserCompanyController.getFullCompanyByUserIdentification:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Listar todos los establecimientos de un usuario
   * GET /api/user-company/:identification/establishments
   */
  async getEstablishmentsByUserIdentification(req: Request, res: Response) {
    try {
      const { identification } = req.params;

      if (!identification) {
        return res.status(400).json({
          success: false,
          message: 'Identificación es requerida'
        });
      }

      console.log(`🏢 Listando establecimientos para usuario: ${identification}`);

      // Buscar establecimientos por identificación de usuario
      const establishments = await prisma.establishment.findMany({
        where: {
          company: {
            users: {
              some: {
                identification: identification,
                is_active: true
              }
            }
          },
          is_active: true
        },
        include: {
          company: {
            select: {
              business_name: true,
              ruc: true
            }
          },
          emission_points: {
            where: {
              is_active: true
            },
            select: {
              id_emission_point: true,
              emission_number: true,
              name: true,
              current_serial: true
            }
          }
        },
        orderBy: {
          establishment_number: 'asc'
        }
      });

      if (establishments.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No se encontraron establecimientos para este usuario'
        });
      }

      console.log(`✅ ${establishments.length} establecimientos encontrados para ${identification}`);

      res.json({
        code: "200",
        success: true,
        message: `${establishments.length} establecimientos encontrados`,
        data: establishments
      });

    } catch (error) {
      console.error('❌ Error en UserCompanyController.getEstablishmentsByUserIdentification:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

// Función para configurar las rutas
export function setupUserCompanyRoutes(app: any) {
  const userCompanyController = new UserCompanyController();

  // Rutas del controlador
  app.get('/api/user-company/:identification', requireRoles(UserRole.CLIENTE), userCompanyController.getCompanyByUserIdentification.bind(userCompanyController));
  app.get('/api/user-company/:identification/full', requireRoles(UserRole.CLIENTE), userCompanyController.getFullCompanyByUserIdentification.bind(userCompanyController));
  app.get('/api/user-company/:identification/establishments', requireRoles(UserRole.CLIENTE), userCompanyController.getEstablishmentsByUserIdentification.bind(userCompanyController));

  console.log('✅ Rutas de UserCompany configuradas');
}
