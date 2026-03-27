import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

// Configuración de multer para manejar archivos
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB máximo
  },
  fileFilter: (req, file, cb) => {
    // Aceptar solo imágenes
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen'));
    }
  }
});

export class EstablishmentController {

  /**
   * GET /api/establishments/:companyId
   * Obtener establishments de una compañía
   */
  async getEstablishmentsByCompany(req: Request, res: Response): Promise<void> {
    try {
      const { companyId } = req.params;

      const establishments = await prisma.establishment.findMany({
        where: { company_id: companyId },
        select: {
          id_establishment: true,
          establishment_number: true,
          name: true,
          address: true,
          logo_url: true,
          created_at: true,
          updated_at: true
        },
        orderBy: { establishment_number: 'asc' }
      });

      res.json({
        code: "200",
        success: true,
        data: establishments,
        count: establishments.length
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentController.getEstablishmentsByCompany:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener establishments'
      });
    }
  }

  /**
   * GET /api/establishments/single/:id
   * Obtener un establishment específico
   */
  async getSingleEstablishment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const establishment = await prisma.establishment.findUnique({
        where: { id_establishment: id },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          }
        }
      });

      if (!establishment) {
        res.status(404).json({
          success: false,
          error: 'Establishment no encontrado'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: establishment
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentController.getSingleEstablishment:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener establishment'
      });
    }
  }

  /**
   * PUT /api/establishments/:id
   * Actualizar información del establishment (sin logo)
   */
  async updateEstablishment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { establishment_name, establishment_address } = req.body;

      // Validar que el establishment existe
      const existingEstablishment = await prisma.establishment.findUnique({
        where: { id_establishment: id }
      });

      if (!existingEstablishment) {
        res.status(404).json({
          success: false,
          error: 'Establishment no encontrado'
        });
        return;
      }

      // Actualizar establishment
      const updatedEstablishment = await prisma.establishment.update({
        where: { id_establishment: id },
        data: {
          name: establishment_name || existingEstablishment.name,
          address: establishment_address || existingEstablishment.address,
          updated_at: new Date()
        },
        include: {
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          }
        }
      });

      console.log(`✅ Establishment actualizado: ${updatedEstablishment.establishment_number}`);

      res.json({
        code: "200",
        success: true,
        message: 'Establishment actualizado exitosamente',
        data: updatedEstablishment
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentController.updateEstablishment:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar establishment'
      });
    }
  }

  /**
   * POST /api/establishments/:id/logo
   * Actualizar logo del establishment (upload de archivo)
   */
  async uploadLogo(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!req.file) {
        res.status(400).json({
          success: false,
          error: 'No se proporcionó archivo de imagen'
        });
        return;
      }

      // Validar que el establishment existe
      const existingEstablishment = await prisma.establishment.findUnique({
        where: { id_establishment: id }
      });

      if (!existingEstablishment) {
        res.status(404).json({
          success: false,
          error: 'Establishment no encontrado'
        });
        return;
      }

      // Convertir imagen a Base64
      const logoBase64 = req.file.buffer.toString('base64');
      const logoDataUrl = `data:${req.file.mimetype};base64,${logoBase64}`;

      // Actualizar logo en la base de datos
      const updatedEstablishment = await prisma.establishment.update({
        where: { id_establishment: id },
        data: {
          logo_url: logoDataUrl,
          updated_at: new Date()
        },
        select: {
          id_establishment: true,
          establishment_number: true,
          name: true,
          logo_url: true,
          updated_at: true
        }
      });

      console.log(`✅ Logo actualizado para establishment: ${updatedEstablishment.establishment_number}`);

      res.json({
        code: "200",
        success: true,
        message: 'Logo actualizado exitosamente',
        data: {
          establishment_number: updatedEstablishment.establishment_number,
          establishment_name: updatedEstablishment.name,
          logo_updated: true,
          logo_size: req.file.size,
          logo_type: req.file.mimetype,
          updated_at: updatedEstablishment.updated_at
        }
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentController.uploadLogo:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar logo'
      });
    }
  }

  /**
   * DELETE /api/establishments/:id/logo
   * Eliminar logo del establishment
   */
  async deleteLogo(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Validar que el establishment existe
      const existingEstablishment = await prisma.establishment.findUnique({
        where: { id_establishment: id }
      });

      if (!existingEstablishment) {
        res.status(404).json({
          success: false,
          error: 'Establishment no encontrado'
        });
        return;
      }

      // Eliminar logo
      const updatedEstablishment = await prisma.establishment.update({
        where: { id_establishment: id },
        data: {
          logo_url: null,
          updated_at: new Date()
        },
        select: {
          id_establishment: true,
          establishment_number: true,
          name: true,
          updated_at: true
        }
      });

      console.log(`✅ Logo eliminado para establishment: ${updatedEstablishment.establishment_number}`);

      res.json({
        code: "200",
        success: true,
        message: 'Logo eliminado exitosamente',
        data: updatedEstablishment
      });

    } catch (error: any) {
      console.error('❌ Error en EstablishmentController.deleteLogo:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar logo'
      });
    }
  }

  /**
   * Configurar rutas del controlador
   */
  static setupEstablishmentRoutes(app: any): void {
    const establishmentController = new EstablishmentController();

    // GET /api/establishments/:companyId - Obtener establishments por compañía
    app.get('/api/establishments/:companyId', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => {
      establishmentController.getEstablishmentsByCompany(req, res);
    });

    // GET /api/establishments/single/:id - Obtener un establishment específico
    app.get('/api/establishments/single/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => {
      establishmentController.getSingleEstablishment(req, res);
    });

    // PUT /api/establishments/:id - Actualizar información del establishment
    app.put('/api/establishments/:id', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => {
      establishmentController.updateEstablishment(req, res);
    });

    // POST /api/establishments/:id/logo - Subir logo (archivo)
    app.post('/api/establishments/:id/logo', requireRoles(UserRole.CLIENTE), upload.single('logo'), (req: Request, res: Response) => {
      establishmentController.uploadLogo(req, res);
    });

    // DELETE /api/establishments/:id/logo - Eliminar logo
    app.delete('/api/establishments/:id/logo', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => {
      establishmentController.deleteLogo(req, res);
    });

    console.log('✅ Rutas de Establishment configuradas');
  }
}