import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CompanyManagementController {
  /**
   * GET /api/companies
   * Obtener todas las empresas con paginación
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { page = '1', limit = '10', search, is_active } = req.query;
      
      console.log('🔍 Obteniendo empresas...');
      console.log('📝 Filtros:', { page, limit, search, is_active });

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
      
      // Obtener empresas con paginación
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
        orderBy: [
          { business_name: 'asc' }
        ],
        skip: offset,
        take: limitNum
      });

      const totalPages = Math.ceil(total / limitNum);

      console.log(`   📊 Empresas encontradas: ${companies.length} de ${total}`);

      // Transformar datos para estructura plana
      const transformedCompanies = companies.map(company => ({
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
        id_city: company.city?.id_city,
        city_name: company.city?.name,
        id_environment: company.environment?.id_environment,
        environment_code: company.environment?.code,
        environment_name: company.environment?.name,
        id_identification_type: company.identification_type?.id_identification_type,
        identification_code: company.identification_type?.code,
        identification_name: company.identification_type?.name
      }));

      res.json({
        code: "200",
        success: true,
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

    } catch (error: any) {
      console.error('❌ Error en CompanyManagementController.getAll:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener empresas',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/companies/:id
   * Obtener una empresa por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando empresa con ID: ${id}`);

      const company = await prisma.company.findUnique({
        where: { id_company: id },
        select: {
          id_company: true,
          business_name: true,
          ruc: true,
          commercial_name: true,
          matrix_address: true,
          phone_number: true,
          email: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          _count: {
            select: {
              establishments: true,
              users: true,
              certificates: true
            }
          }
        }
      });

      if (!company) {
        res.status(404).json({
          success: false,
          error: 'Empresa no encontrada'
        });
        return;
      }

      console.log(`   ✅ Empresa encontrada: ${company.business_name}`);

      res.json({
        code: "200",
        success: true,
        data: company
      });

    } catch (error: any) {
      console.error('❌ Error en CompanyManagementController.getById:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener empresa',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * DELETE /api/companies/:id
   * Eliminar una empresa
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🗑️ Eliminando empresa con ID: ${id}`);

      // Verificar si la empresa existe
      const company = await prisma.company.findUnique({
        where: { id_company: id },
        select: {
          id_company: true,
          business_name: true,
          _count: {
            select: {
              establishments: true,
              users: true,
              certificates: true,
              invoices: true
            }
          }
        }
      });

      if (!company) {
        res.status(404).json({
          success: false,
          error: 'Empresa no encontrada'
        });
        return;
      }

      // Verificar si tiene datos relacionados
      const hasRelatedData = company._count.establishments > 0 || 
                           company._count.users > 0 || 
                           company._count.certificates > 0 || 
                           company._count.invoices > 0;

      if (hasRelatedData) {
        res.status(400).json({
          success: false,
          error: 'No se puede eliminar la empresa porque tiene datos relacionados',
          details: {
            establishments: company._count.establishments,
            users: company._count.users,
            certificates: company._count.certificates,
            invoices: company._count.invoices
          }
        });
        return;
      }

      // Eliminar la empresa
      await prisma.company.delete({
        where: { id_company: id }
      });

      console.log(`   ✅ Empresa eliminada: ${company.business_name}`);

      res.json({
        code: "200",
        success: true,
        message: 'Empresa eliminada exitosamente',
        data: {
          id_company: id,
          business_name: company.business_name
        }
      });

    } catch (error: any) {
      console.error('❌ Error en CompanyManagementController.delete:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Error al eliminar empresa',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }
}
