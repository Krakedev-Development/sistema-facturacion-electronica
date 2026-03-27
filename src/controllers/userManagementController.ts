import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class UserManagementController {
  /**
   * GET /api/users
   * Obtener todos los usuarios con paginación
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { page = '1', limit = '10', search, is_active, company_id } = req.query;
      
      console.log('🔍 Obteniendo usuarios...');
      console.log('📝 Filtros:', { page, limit, search, is_active, company_id });

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const offset = (pageNum - 1) * limitNum;

      // Construir filtros
      const where: any = {};
      
      if (search) {
        where.OR = [
          { full_name: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
          { identification: { contains: search as string, mode: 'insensitive' } }
        ];
      }
      
      if (is_active !== undefined) {
        where.is_active = is_active === 'true';
      }

      if (company_id) {
        where.company_id = company_id;
      }

      // Obtener total de registros
      const total = await prisma.user.count({ where });
      
      // Obtener usuarios con paginación
      const users = await prisma.user.findMany({
        where,
        select: {
          id_user: true,
          full_name: true,
          email: true,
          identification: true,
          phone_number: true,
          is_active: true,
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          role: {
            select: {
              id_role: true,
              name: true
            }
          }
        },
        orderBy: [
          { full_name: 'asc' }
        ],
        skip: offset,
        take: limitNum
      });

      const totalPages = Math.ceil(total / limitNum);

      console.log(`   📊 Usuarios encontrados: ${users.length} de ${total}`);

      // Transformar datos para estructura plana
      const transformedUsers = users.map(user => ({
        id_user: user.id_user,
        full_name: user.full_name,
        email: user.email,
        identification: user.identification,
        phone_number: user.phone_number,
        is_active: user.is_active,
        id_company: user.company?.id_company,
        business_name: user.company?.business_name,
        ruc: user.company?.ruc,
        id_role: user.role?.id_role,
        name: user.role?.name
      }));

      res.json({
        code: "200",
        success: true,
        data: {
          users: transformedUsers,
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

    } catch (error: any) {
      console.error('❌ Error en UserManagementController.getAll:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener usuarios',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/users/:id
   * Obtener un usuario por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando usuario con ID: ${id}`);

      const user = await prisma.user.findUnique({
        where: { id_user: id },
        select: {
          id_user: true,
          full_name: true,
          email: true,
          identification: true,
          phone_number: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          role: {
            select: {
              id_role: true,
              name: true,
              description: true
            }
          }
        }
      });

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
        return;
      }

      console.log(`   ✅ Usuario encontrado: ${user.full_name}`);

      res.json({
        code: "200",
        success: true,
        data: user
      });

    } catch (error: any) {
      console.error('❌ Error en UserManagementController.getById:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener usuario',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * PUT /api/users/:id
   * Actualizar un usuario
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const {
        full_name,
        email,
        identification,
        phone_number,
        is_active,
        role_id,
        company_id
      } = req.body;

      console.log(`🔄 Actualizando usuario con ID: ${id}`);
      console.log('📝 Datos recibidos:', req.body);

      // Verificar que el usuario exista
      const existingUser = await prisma.user.findUnique({
        where: { id_user: id },
        select: {
          id_user: true,
          email: true,
          company_id: true
        }
      });

      if (!existingUser) {
        res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
        return;
      }

      // Verificar unicidad del email si se intenta cambiar
      if (email && email !== existingUser.email) {
        const duplicateEmail = await prisma.user.findUnique({
          where: { email }
        });

        if (duplicateEmail) {
          res.status(409).json({
            success: false,
            error: 'Ya existe un usuario con ese email'
          });
          return;
        }
      }

      // Verificar que el rol exista si se proporciona
      if (role_id) {
        const role = await prisma.role.findUnique({
          where: { id_role: role_id }
        });

        if (!role) {
          res.status(404).json({
            success: false,
            error: 'El rol especificado no existe'
          });
          return;
        }
      }

      // Verificar que la empresa exista si se proporciona
      if (company_id) {
        const company = await prisma.company.findUnique({
          where: { id_company: company_id }
        });

        if (!company) {
          res.status(404).json({
            success: false,
            error: 'La empresa especificada no existe'
          });
          return;
        }
      }

      // Preparar datos para actualización (solo campos proporcionados)
      const updateData: any = {};
      
      if (full_name !== undefined) updateData.full_name = full_name;
      if (email !== undefined) updateData.email = email;
      if (identification !== undefined) updateData.identification = identification;
      if (phone_number !== undefined) updateData.phone_number = phone_number;
      if (is_active !== undefined) updateData.is_active = is_active;
      if (role_id !== undefined) updateData.role_id = role_id;
      if (company_id !== undefined) updateData.company_id = company_id;

      // Verificar que se proporcione al menos un campo para actualizar
      if (Object.keys(updateData).length === 0) {
        res.status(400).json({
          success: false,
          error: 'Se requiere al menos un campo para actualizar'
        });
        return;
      }

      // Actualizar usuario
      const updatedUser = await prisma.user.update({
        where: { id_user: id },
        data: updateData,
        select: {
          id_user: true,
          full_name: true,
          email: true,
          identification: true,
          phone_number: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          company: {
            select: {
              id_company: true,
              business_name: true,
              ruc: true
            }
          },
          role: {
            select: {
              id_role: true,
              name: true
            }
          }
        }
      });

      console.log('✅ Usuario actualizado exitosamente:', updatedUser.id_user);

      res.json({
        code: "200",
        success: true,
        message: 'Usuario actualizado exitosamente',
        data: updatedUser
      });

    } catch (error) {
      console.error('❌ Error en UserManagementController.update:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al actualizar usuario',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/users/:id
   * Eliminar un usuario
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando usuario con ID: ${id}`);

      // Verificar si el usuario existe
      const user = await prisma.user.findUnique({
        where: { id_user: id },
        select: {
          id_user: true,
          full_name: true,
          email: true,
          company_id: true,
          company: {
            select: {
              business_name: true
            }
          }
        }
      });

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'Usuario no encontrado'
        });
        return;
      }

      // Verificar si es el último usuario de la empresa
      const companyUsersCount = await prisma.user.count({
        where: { company_id: user.company_id }
      });

      if (companyUsersCount <= 1) {
        res.status(400).json({
          success: false,
          error: 'No se puede eliminar el último usuario de la empresa',
          details: {
            company: user.company?.business_name,
            remaining_users: companyUsersCount
          }
        });
        return;
      }

      // Eliminar el usuario
      await prisma.user.delete({
        where: { id_user: id }
      });

      console.log(`   ✅ Usuario eliminado: ${user.full_name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Usuario eliminado exitosamente',
        data: {
          id_user: id,
          full_name: user.full_name,
          email: user.email
        }
      });

    } catch (error: any) {
      console.error('❌ Error en UserManagementController.delete:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar usuario',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }
}
