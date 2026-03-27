import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Servicio para obtener la estructura de establecimientos y puntos de emisión de una empresa
 */
export class CompanyStructureService {


  /**
   * Obtiene un establecimiento específico por ID con sus puntos de emisión y datos de la empresa
   */
  async getEstablishmentById(establishment_id: string): Promise<{
    id_establishment: string;
    establishment_number: string;
    name: string;
    address: string;
    logo_url: string | null;
    regime: string;
    phone_number: string | null;
    email: string | null;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
    company: {
      id_company: string;
      ruc: string;
      business_name: string;
      commercial_name: string;
      legal_representative: string;
      matrix_address: string;
      city: {
        id_city: string;
        name: string;
      };
    };
    emission_points: Array<{
      id_emission_point: string;
      emission_number: string;
      name: string;
      current_serial: number;
      initial_serial: number;
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>;
  } | null> {
    try {
      console.info(`🏪 Obteniendo establecimiento por ID: ${establishment_id}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          id_establishment: establishment_id
        },
        include: {
          company: {
            include: {
              city: true
            }
          },
          emission_points: {
            where: {
              is_active: true
            },
            orderBy: {
              emission_number: 'asc'
            }
          }
        }
      });

      if (!establishment) {
        console.warn(`⚠️ No se encontró establecimiento con ID: ${establishment_id}`);
        return null;
      }

      console.info(`✅ Establecimiento encontrado: ${establishment.name} con ${establishment.emission_points.length} puntos de emisión`);

      return {
        id_establishment: establishment.id_establishment,
        establishment_number: establishment.establishment_number,
        name: establishment.name,
        address: establishment.address,
        logo_url: establishment.logo_url,
        regime: establishment.regime,
        phone_number: establishment.phone_number,
        email: establishment.email,
        is_active: establishment.is_active,
        created_at: establishment.created_at,
        updated_at: establishment.updated_at,
        company: {
          id_company: establishment.company.id_company,
          ruc: establishment.company.ruc,
          business_name: establishment.company.business_name,
          commercial_name: establishment.company.commercial_name,
          legal_representative: establishment.company.legal_representative,
          matrix_address: establishment.company.matrix_address,
          city: {
            id_city: establishment.company.city.id_city,
            name: establishment.company.city.name
          }
        },
        emission_points: establishment.emission_points.map(ep => ({
          id_emission_point: ep.id_emission_point,
          emission_number: ep.emission_number,
          name: ep.name,
          current_serial: ep.current_serial,
          initial_serial: ep.initial_serial,
          is_active: ep.is_active,
          created_at: ep.created_at,
          updated_at: ep.updated_at
        }))
      };

    } catch (error) {
      console.error('❌ Error obteniendo establecimiento por ID:', error);
      throw new Error('Error al obtener el establecimiento');
    }
  }

}

/**
 * Instancia singleton del servicio
 */
export const companyStructureService = new CompanyStructureService();
