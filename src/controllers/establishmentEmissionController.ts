import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { EstablishmentEmissionService } from '../services/establishmentEmissionService';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

/**
 * Controlador de Establecimientos y Puntos de Emisión
 * Maneja los endpoints para crear, actualizar y eliminar establecimientos y puntos de emisión
 */
export class EstablishmentEmissionController {
  private prisma = new PrismaClient();
  private establishmentEmissionService = new EstablishmentEmissionService();

  /**
   * POST /api/establishments-emission
   * Crear un establecimiento y su punto de emisión asociado según reglas del SRI Ecuador
   */
  async createEstablishmentWithEmissionPoint(req: Request, res: Response): Promise<void> {
    try {
      const {
        company_id,
        establishment_code,
        establishment_name,
        establishment_address,
        establishment_regime = "RÉGIMEN GENERAL",
        establishment_phone_number,
        establishment_email,
        establishment_logo_url,
        emission_code,
        emission_name,
        initial_serial,
        current_serial
      } = req.body;

      console.log('🏢 Creando establecimiento con punto de emisión según reglas SRI...');
      console.log('📝 Datos recibidos:', req.body);

      // Usar el servicio para manejar la lógica de negocio
      const result = await this.establishmentEmissionService.createEstablishmentWithEmissionPoint({
        company_id,
        establishment_code,
        establishment_name,
        establishment_address,
        establishment_regime,
        establishment_phone_number,
        establishment_email,
        establishment_logo_url,
        emission_code,
        emission_name,
        initial_serial,
        current_serial
      });

      // Preparar respuesta
      const responseData = {
        establishment: {
          id_establishment: result.establishment.id_establishment,
          establishment_number: result.establishment.establishment_number,
          name: result.establishment.name,
          address: result.establishment.address,
          regime: result.establishment.regime,
          phone_number: result.establishment.phone_number,
          email: result.establishment.email,
          logo_url: result.establishment.logo_url,
          is_active: result.establishment.is_active,
          created_at: result.establishment.created_at
        },
        emission_point: {
          id_emission_point: result.emissionPoint.id_emission_point,
          emission_number: result.emissionPoint.emission_number,
          name: result.emissionPoint.name,
          initial_serial: result.emissionPoint.initial_serial,
          current_serial: result.emissionPoint.current_serial,
          is_active: result.emissionPoint.is_active,
          created_at: result.emissionPoint.created_at
        },
        metadata: {
          is_new_establishment: result.isNewEstablishment,
          numbering_format: `${result.establishment.establishment_number}-${result.emissionPoint.emission_number}-XXXXXX`,
          sri_compliant: true
        }
      };

      const message = result.isNewEstablishment 
        ? 'Establecimiento y punto de emisión creados exitosamente'
        : 'Punto de emisión creado en establecimiento existente';

      res.status(201).json({
        code: "201",
        success: true,
        message: message,
        data: responseData
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentEmissionController.createEstablishmentWithEmissionPoint:', error);
      console.error('❌ Stack trace:', error.stack);

      // Determinar código de estado según el tipo de error
      let statusCode = 500;
      if (error.message.includes('es obligatorio') || 
          error.message.includes('debe ser un string') ||
          error.message.includes('no puede ser menor')) {
        statusCode = 400;
      } else if (error.message.includes('no encontrada') || 
                 error.message.includes('no encontrado')) {
        statusCode = 404;
      } else if (error.message.includes('Ya existe')) {
        statusCode = 409;
      }

      res.status(statusCode).json({
        success: false,
        error: error.message || 'Error al crear establecimiento y punto de emisión',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/emission-points/:id
   * Actualizar un punto de emisión
   */
  async updateEmissionPoint(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        emission_number,
        name,
        initial_serial,
        current_serial,
        is_active
      } = req.body;

      console.log(`🔄 Actualizando punto de emisión con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el punto de emisión existe
      const existingEmissionPoint = await this.prisma.emissionPoint.findUnique({
        where: { id_emission_point: id },
        include: {
          establishment: {
            select: {
              id_establishment: true,
              establishment_number: true,
              name: true
            }
          }
        }
      });

      if (!existingEmissionPoint) {
        res.status(404).json({
          success: false,
          error: 'Punto de emisión no encontrado'
        });
        return;
      }

      // Verificar unicidad del número de emisión si se intenta cambiar
      if (emission_number && emission_number !== existingEmissionPoint.emission_number) {
        const duplicateEmissionNumber = await this.prisma.emissionPoint.findFirst({
          where: {
            establishment_id: existingEmissionPoint.establishment_id,
            emission_number: emission_number,
            id_emission_point: { not: id }
          }
        });

        if (duplicateEmissionNumber) {
          res.status(409).json({
            success: false,
            error: `Ya existe un punto de emisión con el número ${emission_number} en este establecimiento`
          });
          return;
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (emission_number !== undefined) updateData.emission_number = emission_number;
      if (name !== undefined) updateData.name = name;
      if (initial_serial !== undefined) updateData.initial_serial = initial_serial;
      if (current_serial !== undefined) updateData.current_serial = current_serial;
      if (is_active !== undefined) updateData.is_active = is_active;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          error: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar punto de emisión
      const updatedEmissionPoint = await this.prisma.emissionPoint.update({
        where: { id_emission_point: id },
        data: updateData,
        select: {
          id_emission_point: true,
          emission_number: true,
          name: true,
          initial_serial: true,
          current_serial: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          establishment: {
            select: {
              id_establishment: true,
              establishment_number: true,
              name: true
            }
          }
        }
      });

      console.log(`✅ Punto de emisión actualizado: ${updatedEmissionPoint.name} (${updatedEmissionPoint.emission_number})`);

      res.json({
        code: "200",
        success: true,
        message: 'Punto de emisión actualizado exitosamente',
        data: updatedEmissionPoint
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentEmissionController.updateEmissionPoint:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar punto de emisión',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/emission-points/:id
   * Eliminar un punto de emisión (hard delete)
   */
  async deleteEmissionPoint(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando punto de emisión con ID: ${id}`);

      // Verificar que el punto de emisión existe
      const existingEmissionPoint = await this.prisma.emissionPoint.findUnique({
        where: { id_emission_point: id },
        select: {
          id_emission_point: true,
          emission_number: true,
          name: true,
          establishment_id: true,
          _count: {
            select: {
              invoices: true
            }
          }
        }
      });

      if (!existingEmissionPoint) {
        res.status(404).json({
          success: false,
          error: 'Punto de emisión no encontrado'
        });
        return;
      }

      // Verificar si tiene facturas asociadas
      const hasInvoices = existingEmissionPoint._count.invoices > 0;

      if (hasInvoices) {
        res.status(400).json({
          success: false,
          error: 'No se puede eliminar el punto de emisión porque tiene facturas asociadas',
          related_data: {
            invoices: existingEmissionPoint._count.invoices
          }
        });
        return;
      }

      // Realizar hard delete
      await this.prisma.emissionPoint.delete({
        where: { id_emission_point: id }
      });

      console.log(`✅ Punto de emisión eliminado: ${existingEmissionPoint.name} (${existingEmissionPoint.emission_number})`);

      res.json({
        code: "200",
        success: true,
        message: 'Punto de emisión eliminado exitosamente',
        data: {
          id_emission_point: existingEmissionPoint.id_emission_point,
          emission_number: existingEmissionPoint.emission_number,
          name: existingEmissionPoint.name
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentEmissionController.deleteEmissionPoint:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar punto de emisión',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/establishments/:id
   * Eliminar un establecimiento (hard delete)
   */
  async deleteEstablishment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando establecimiento con ID: ${id}`);

      // Verificar que el establecimiento existe
      const existingEstablishment = await this.prisma.establishment.findUnique({
        where: { id_establishment: id },
        select: {
          id_establishment: true,
          establishment_number: true,
          name: true,
          _count: {
            select: {
              emission_points: true
            }
          }
        }
      });

      if (!existingEstablishment) {
        res.status(404).json({
          success: false,
          error: 'Establecimiento no encontrado'
        });
        return;
      }

      // Verificar si tiene puntos de emisión relacionados
      const hasEmissionPoints = existingEstablishment._count.emission_points > 0;

      if (hasEmissionPoints) {
        // Verificar si alguno de los puntos de emisión tiene facturas
        const emissionPointsWithInvoices = await this.prisma.emissionPoint.findMany({
          where: { establishment_id: id },
          select: {
            id_emission_point: true,
            emission_number: true,
            name: true,
            _count: {
              select: {
                invoices: true
              }
            }
          }
        });

        const totalInvoices = emissionPointsWithInvoices.reduce((sum, ep) => sum + ep._count.invoices, 0);

        if (totalInvoices > 0) {
          res.status(400).json({
            success: false,
            error: 'No se puede eliminar el establecimiento porque tiene facturas asociadas a través de sus puntos de emisión',
            related_data: {
              emission_points: existingEstablishment._count.emission_points,
              invoices: totalInvoices
            }
          });
          return;
        }
      }

      // Realizar hard delete
      await this.prisma.establishment.delete({
        where: { id_establishment: id }
      });

      console.log(`✅ Establecimiento eliminado: ${existingEstablishment.name} (${existingEstablishment.establishment_number})`);

      res.json({
        code: "200",
        success: true,
        message: 'Establecimiento eliminado exitosamente',
        data: {
          id_establishment: existingEstablishment.id_establishment,
          establishment_number: existingEstablishment.establishment_number,
          name: existingEstablishment.name
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentEmissionController.deleteEstablishment:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar establecimiento',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/establishments/:id/emission-points
   * Obtener todos los puntos de emisión de un establecimiento
   */
  async getEmissionPointsByEstablishment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Obteniendo puntos de emisión del establecimiento: ${id}`);

      // Verificar que el establecimiento existe
      const establishment = await this.prisma.establishment.findUnique({
        where: { id_establishment: id },
        select: {
          id_establishment: true,
          establishment_number: true,
          name: true,
          company_id: true
        }
      });

      if (!establishment) {
        res.status(404).json({
          success: false,
          error: 'Establecimiento no encontrado'
        });
        return;
      }

      // Obtener puntos de emisión del establecimiento
      const emissionPoints = await this.prisma.emissionPoint.findMany({
        where: { establishment_id: id },
        select: {
          id_emission_point: true,
          emission_number: true,
          name: true,
          initial_serial: true,
          current_serial: true,
          is_active: true,
          created_at: true,
          updated_at: true
        },
        orderBy: { emission_number: 'asc' }
      });

      console.log(`📊 Puntos de emisión encontrados: ${emissionPoints.length}`);

      res.json({
        code: "200",
        success: true,
        message: 'Puntos de emisión obtenidos exitosamente',
        data: {
          establishment: {
            id_establishment: establishment.id_establishment,
            establishment_number: establishment.establishment_number,
            name: establishment.name,
            company_id: establishment.company_id
          },
          emission_points: emissionPoints
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentEmissionController.getEmissionPointsByEstablishment:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener puntos de emisión',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /health
   * Health check del servicio
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de establecimientos y puntos de emisión operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        createEstablishmentWithEmissionPoint: 'POST /api/establishments-emission',
        updateEmissionPoint: 'PUT /api/emission-points/:id',
        deleteEmissionPoint: 'DELETE /api/emission-points/:id',
        deleteEstablishment: 'DELETE /api/establishments/:id',
        getEmissionPointsByEstablishment: 'GET /api/establishments/:id/emission-points'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupEstablishmentEmissionRoutes(router: any): void {
  const controller = new EstablishmentEmissionController();

  // Health check
  router.get('/api/establishments-emission/health', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res));
  
  // Rutas principales
  router.post('/api/establishments-emission', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.createEstablishmentWithEmissionPoint(req, res));
  router.put('/api/emission-points/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.updateEmissionPoint(req, res));
  router.delete('/api/emission-points/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.deleteEmissionPoint(req, res));
  router.delete('/api/establishments/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.deleteEstablishment(req, res));
  router.get('/api/establishments/:id/emission-points', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getEmissionPointsByEstablishment(req, res));
}
