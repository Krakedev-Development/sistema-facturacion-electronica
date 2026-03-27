import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { UserRole } from '../enums/user-roles.enum';
import { requireRoles, requireAuth } from '../middleware/roleAuthMiddleware';

const prisma = new PrismaClient();

export class PaymentMethodController {
  
  /**
   * Listar todos los métodos de pago
   * GET /api/payment-methods
   */
  async list(req: Request, res: Response) {
    try {
      console.log('💳 Listando métodos de pago...');

      const paymentMethods = await prisma.paymentMethod.findMany({
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        },
        orderBy: {
          code: 'asc'
        }
      });

      if (paymentMethods.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No se encontraron métodos de pago'
        });
      }

      console.log(`✅ ${paymentMethods.length} métodos de pago encontrados`);

      res.json({
        code: "200",
        success: true,
        message: `${paymentMethods.length} métodos de pago encontrados`,
        data: paymentMethods
      });

    } catch (error) {
      console.error('❌ Error en PaymentMethodController.list:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Obtener un método de pago por código
   * GET /api/payment-methods/:code
   */
  async getByCode(req: Request, res: Response) {
    try {
      const { code } = req.params;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: 'Código es requerido'
        });
      }

      console.log(`🔍 Buscando método de pago con código: ${code}`);

      const paymentMethod = await prisma.paymentMethod.findUnique({
        where: { code },
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      if (!paymentMethod) {
        return res.status(404).json({
          success: false,
          message: `Método de pago con código ${code} no encontrado`
        });
      }

      console.log(`✅ Método de pago encontrado: ${paymentMethod.name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Método de pago encontrado',
        data: paymentMethod
      });

    } catch (error) {
      console.error('❌ Error en PaymentMethodController.getByCode:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Obtener un método de pago por ID
   * GET /api/payment-methods/id/:id
   */
  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'ID es requerido'
        });
      }

      console.log(`🔍 Buscando método de pago por ID: ${id}`);

      const paymentMethod = await prisma.paymentMethod.findUnique({
        where: { id_payment_method: id },
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      if (!paymentMethod) {
        return res.status(404).json({
          success: false,
          message: 'Método de pago no encontrado'
        });
      }

      console.log(`✅ Método de pago encontrado: ${paymentMethod.name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Método de pago encontrado',
        data: paymentMethod
      });

    } catch (error) {
      console.error('❌ Error en PaymentMethodController.getById:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Crear un nuevo método de pago
   * POST /api/payment-methods
   */
  async create(req: Request, res: Response) {
    try {
      const { code, name, description } = req.body;

      console.log('🆕 Creando nuevo método de pago...');
      console.log('📝 Datos recibidos:', { code, name, description });

      // Validaciones obligatorias
      if (!code) {
        res.status(400).json({
          success: false,
          message: 'El código es obligatorio'
        });
        return;
      }

      if (!name) {
        res.status(400).json({
          success: false,
          message: 'El nombre es obligatorio'
        });
        return;
      }

      // Verificar que el código no exista
      const existingPaymentMethod = await prisma.paymentMethod.findUnique({
        where: { code }
      });

      if (existingPaymentMethod) {
        res.status(409).json({
          success: false,
          message: 'Ya existe un método de pago con ese código'
        });
        return;
      }

      // Crear método de pago
      const paymentMethod = await prisma.paymentMethod.create({
        data: {
          code,
          name,
          description: description || null
        },
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log('✅ Método de pago creado exitosamente:', paymentMethod.id_payment_method);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Método de pago creado exitosamente',
        data: paymentMethod
      });

    } catch (error: any) {
      console.error('❌ Error en PaymentMethodController.create:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Actualizar un método de pago existente
   * PUT /api/payment-methods/:id
   */
  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { code, name, description } = req.body;

      console.log(`🔄 Actualizando método de pago con ID: ${id}`);
      console.log('📝 Datos recibidos:', { code, name, description });

      // Verificar que el método de pago exista
      const existingPaymentMethod = await prisma.paymentMethod.findUnique({
        where: { id_payment_method: id }
      });

      if (!existingPaymentMethod) {
        res.status(404).json({
          success: false,
          message: 'Método de pago no encontrado'
        });
        return;
      }

      // Verificar que el código no exista en otro método de pago
      if (code && code !== existingPaymentMethod.code) {
        const duplicatePaymentMethod = await prisma.paymentMethod.findUnique({
          where: { code }
        });

        if (duplicatePaymentMethod) {
          res.status(409).json({
            success: false,
            message: 'Ya existe un método de pago con ese código'
          });
          return;
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (code !== undefined) updateData.code = code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          message: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar método de pago
      const updatedPaymentMethod = await prisma.paymentMethod.update({
        where: { id_payment_method: id },
        data: updateData,
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log('✅ Método de pago actualizado exitosamente:', updatedPaymentMethod.id_payment_method);

      res.json({
        code: "200",
        success: true,
        message: 'Método de pago actualizado exitosamente',
        data: updatedPaymentMethod
      });

    } catch (error: any) {
      console.error('❌ Error en PaymentMethodController.update:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Eliminar un método de pago
   * DELETE /api/payment-methods/:id
   */
  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      console.log(`🗑️ Eliminando método de pago con ID: ${id}`);

      // Verificar que el método de pago exista
      const existingPaymentMethod = await prisma.paymentMethod.findUnique({
        where: { id_payment_method: id },
        select: {
          id_payment_method: true,
          code: true,
          name: true,
          description: true
        }
      });

      if (!existingPaymentMethod) {
        res.status(404).json({
          success: false,
          message: 'Método de pago no encontrado'
        });
        return;
      }

      // Verificar si hay pagos usando este método de pago
      const paymentsCount = await prisma.invoicePayment.count({
        where: { payment_method_id: id }
      });

      if (paymentsCount > 0) {
        res.status(409).json({
          success: false,
          message: 'No se puede eliminar este método de pago porque tiene pagos asociados'
        });
        return;
      }

      // Eliminar método de pago
      await prisma.paymentMethod.delete({
        where: { id_payment_method: id }
      });

      console.log('✅ Método de pago eliminado exitosamente:', existingPaymentMethod.code);

      res.json({
        code: "200",
        success: true,
        message: 'Método de pago eliminado exitosamente de la base de datos',
        data: {
          id_payment_method: existingPaymentMethod.id_payment_method,
          code: existingPaymentMethod.code,
          name: existingPaymentMethod.name,
          description: existingPaymentMethod.description,
          deleted_at: new Date().toISOString()
        }
      });

    } catch (error: any) {
      console.error('❌ Error en PaymentMethodController.delete:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Health check del servicio de métodos de pago
   * GET /api/payment-methods/health
   */
  async healthCheck(req: Request, res: Response) {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de métodos de pago operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        list: 'GET /api/payment-methods',
        getById: 'GET /api/payment-methods/id/:id',
        getByCode: 'GET /api/payment-methods/:code',
        create: 'POST /api/payment-methods',
        update: 'PUT /api/payment-methods/:id',
        delete: 'DELETE /api/payment-methods/:id'
      }
    });
  }
}

// Función para configurar las rutas
export function setupPaymentMethodRoutes(app: any) {
  const paymentMethodController = new PaymentMethodController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  app.get('/api/payment-methods/health', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR), paymentMethodController.healthCheck.bind(paymentMethodController));

  // Rutas GET (en orden específico para evitar conflictos)
  app.get('/api/payment-methods', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR),paymentMethodController.list.bind(paymentMethodController));
  app.get('/api/payment-methods/id/:id', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR), paymentMethodController.getById.bind(paymentMethodController));
  app.get('/api/payment-methods/:code', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR), paymentMethodController.getByCode.bind(paymentMethodController));

  // Rutas POST, PUT y DELETE
  app.post('/api/payment-methods',requireRoles(UserRole.ADMINISTRADOR), paymentMethodController.create.bind(paymentMethodController));
  app.put('/api/payment-methods/:id', requireRoles(UserRole.ADMINISTRADOR), paymentMethodController.update.bind(paymentMethodController));
  app.delete('/api/payment-methods/:id', requireRoles(UserRole.ADMINISTRADOR), paymentMethodController.delete.bind(paymentMethodController));

  console.log('✅ Rutas de PaymentMethod configuradas');
}
