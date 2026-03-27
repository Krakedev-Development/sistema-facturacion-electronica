import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles, requireAuth } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

const prisma = new PrismaClient();

export class DocumentTypeController {
  
  /**
   * Listar todos los tipos de documentos
   * GET /api/document-types
   */
  async list(req: Request, res: Response) {
    try {
      console.log('📄 Listando tipos de documentos...');

      const documentTypes = await prisma.documentType.findMany({
        select: {
          id_document_type: true,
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

      if (documentTypes.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No se encontraron tipos de documentos'
        });
      }

      console.log(`✅ ${documentTypes.length} tipos de documentos encontrados`);

      res.json({
        code: "200",
        success: true,
        message: `${documentTypes.length} tipos de documentos encontrados`,
        data: documentTypes
      });

    } catch (error) {
      console.error('❌ Error en DocumentTypeController.list:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Obtener un tipo de documento por código
   * GET /api/document-types/:code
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

      console.log(`🔍 Buscando tipo de documento con código: ${code}`);

      const documentType = await prisma.documentType.findUnique({
        where: { code },
        select: {
          id_document_type: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      if (!documentType) {
        return res.status(404).json({
          success: false,
          message: `Tipo de documento con código ${code} no encontrado`
        });
      }

      console.log(`✅ Tipo de documento encontrado: ${documentType.name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de documento encontrado',
        data: documentType
      });

    } catch (error) {
      console.error('❌ Error en DocumentTypeController.getByCode:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * POST /api/document-types
   * Crear un nuevo tipo de documento
   */
  async create(req: Request, res: Response) {
    try {
      const { code, name, description } = req.body;

      // Validaciones básicas
      if (!code) {
        return res.status(400).json({
          success: false,
          message: 'El código es requerido'
        });
      }

      if (!name) {
        return res.status(400).json({
          success: false,
          message: 'El nombre es requerido'
        });
      }

      // Verificar que el código no exista
      const existingDocumentType = await prisma.documentType.findUnique({
        where: { code }
      });

      if (existingDocumentType) {
        return res.status(409).json({
          success: false,
          message: 'Ya existe un tipo de documento con ese código'
        });
      }

      console.log('📄 Creando nuevo tipo de documento:', name);

      const newDocumentType = await prisma.documentType.create({
        data: {
          code,
          name,
          description: description || null
        },
        select: {
          id_document_type: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log('✅ Tipo de documento creado exitosamente:', newDocumentType.id_document_type);

      res.status(201).json({
        code: "201",
        success: true,
        message: 'Tipo de documento creado exitosamente',
        data: newDocumentType
      });

    } catch (error) {
      console.error('❌ Error en DocumentTypeController.create:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * PUT /api/document-types/:id
   * Actualizar un tipo de documento existente
   */
  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { code, name, description } = req.body;

      console.log(`🔄 Actualizando tipo de documento con ID: ${id}`);

      // Verificar que el tipo de documento exista
      const existingDocumentType = await prisma.documentType.findUnique({
        where: { id_document_type: id }
      });

      if (!existingDocumentType) {
        return res.status(404).json({
          success: false,
          message: 'Tipo de documento no encontrado'
        });
      }

      // Validar unicidad del código si se intenta cambiar
      if (code && code !== existingDocumentType.code) {
        const duplicateCode = await prisma.documentType.findUnique({
          where: { code }
        });

        if (duplicateCode) {
          return res.status(409).json({
            success: false,
            message: 'Ya existe un tipo de documento con ese código'
          });
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (code !== undefined) updateData.code = code;
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Se requiere al menos un campo para actualizar'
        });
      }

      // Actualizar tipo de documento
      const updatedDocumentType = await prisma.documentType.update({
        where: { id_document_type: id },
        data: updateData,
        select: {
          id_document_type: true,
          code: true,
          name: true,
          description: true,
          created_at: true,
          updated_at: true
        }
      });

      console.log('✅ Tipo de documento actualizado exitosamente:', updatedDocumentType.id_document_type);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de documento actualizado exitosamente',
        data: updatedDocumentType
      });

    } catch (error) {
      console.error('❌ Error en DocumentTypeController.update:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * DELETE /api/document-types/:id
   * Eliminar un tipo de documento (hard delete)
   */
  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      console.log(`🗑️ Eliminando tipo de documento con ID: ${id}`);

      // Verificar que el tipo de documento exista
      const existingDocumentType = await prisma.documentType.findUnique({
        where: { id_document_type: id }
      });

      if (!existingDocumentType) {
        return res.status(404).json({
          success: false,
          message: 'Tipo de documento no encontrado'
        });
      }

      // Verificar si hay documentos relacionados (invoices)
      const relatedInvoices = await prisma.invoice.count({
        where: { document_type_id: id }
      });

      if (relatedInvoices > 0) {
        return res.status(409).json({
          success: false,
          message: `No se puede eliminar el tipo de documento porque tiene ${relatedInvoices} factura(s) relacionada(s)`
        });
      }

      // Eliminar tipo de documento
      await prisma.documentType.delete({
        where: { id_document_type: id }
      });

      console.log('✅ Tipo de documento eliminado exitosamente:', id);

      res.json({
        code: "200",
        success: true,
        message: 'Tipo de documento eliminado exitosamente'
      });

    } catch (error) {
      console.error('❌ Error en DocumentTypeController.delete:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

// Función para configurar las rutas
export function setupDocumentTypeRoutes(app: any) {
  const documentTypeController = new DocumentTypeController();

  // Rutas del controlador
  app.get('/api/document-types', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR), documentTypeController.list.bind(documentTypeController));
  app.get('/api/document-types/:code', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR), documentTypeController.getByCode.bind(documentTypeController));
  
  // Nuevos métodos con control de roles
  app.post('/api/document-types', requireRoles(UserRole.ADMINISTRADOR), documentTypeController.create.bind(documentTypeController));
  app.put('/api/document-types/:id', requireRoles(UserRole.ADMINISTRADOR), documentTypeController.update.bind(documentTypeController));
  app.delete('/api/document-types/:id', requireRoles(UserRole.ADMINISTRADOR), documentTypeController.delete.bind(documentTypeController));

  console.log('✅ Rutas de DocumentType configuradas');
}
