import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

export class CityController {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * GET /api/cities
   * Obtener todas las ciudades con filtro de búsqueda opcional
   * Query params: search (opcional) - buscar por letras en el nombre
   */
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { search } = req.query;
      
      console.log('🔍 Obteniendo ciudades...');
      if (search) {
        console.log(`   🔎 Filtro de búsqueda: "${search}"`);
      }

      // Construir filtro de búsqueda
      const where: any = {
        is_active: true
      };

      if (search && typeof search === 'string' && search.trim().length > 0) {
        where.name = {
          contains: search.trim(),
          mode: 'insensitive' // Búsqueda case-insensitive
        };
      }

      const cities = await this.prisma.city.findMany({
        where,
        select: {
          id_city: true,
          name: true,
          is_active: true
        },
        orderBy: { name: 'asc' }
      });

      console.log(`   📊 Ciudades encontradas: ${cities.length}`);

      res.json({
        code: "200",
        success: true,
        data: cities,
        meta: {
          total: cities.length,
          search: search || null
        }
      });

    } catch (error: any) {
      console.error('❌ Error en CityController.getAll:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener ciudades',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/cities/:id
   * Obtener una ciudad específica por ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      console.log(`🔍 Buscando ciudad con ID: ${id}`);

      const city = await this.prisma.city.findUnique({
        where: { id_city: id },
        select: {
          id_city: true,
          name: true,
          is_active: true
        }
      });

      if (!city) {
        res.status(404).json({
          success: false,
          error: 'Ciudad no encontrada'
        });
        return;
      }

      res.json({
        code: "200",
        success: true,
        data: city
      });

    } catch (error: any) {
      console.error('❌ Error en CityController.getById:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al obtener ciudad',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/cities/search/:query
   * Buscar ciudades por nombre (endpoint específico para búsqueda)
   */
  async search(req: Request, res: Response): Promise<void> {
    try {
      const { query } = req.params;
      console.log(`🔍 Buscando ciudades con query: "${query}"`);

      if (!query || query.trim().length < 2) {
        res.status(400).json({
          success: false,
          error: 'La búsqueda debe tener al menos 2 caracteres'
        });
        return;
      }

      const cities = await this.prisma.city.findMany({
        where: {
          is_active: true,
          name: {
            contains: query.trim(),
            mode: 'insensitive'
          }
        },
        select: {
          id_city: true,
          name: true,
          is_active: true
        },
        orderBy: { name: 'asc' },
        take: 20 // Limitar a 20 resultados para performance
      });

      console.log(`   📊 Ciudades encontradas: ${cities.length}`);

      res.json({
        code: "200",
        success: true,
        data: cities,
        meta: {
          total: cities.length,
          query: query.trim(),
          limit: 20
        }
      });

    } catch (error: any) {
      console.error('❌ Error en CityController.search:', error);
      console.error('❌ Stack trace:', error.stack);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al buscar ciudades',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/cities/health
   * Health check del servicio de ciudades
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de ciudades operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        getAll: 'GET /api/cities?search=query',
        getById: 'GET /api/cities/:id',
        search: 'GET /api/cities/search/:query'
      }
    });
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupCityRoutes(router: any): void {
  const controller = new CityController();

  // Health check (PRIMERO - antes de :id para que no lo capture)
  router.get('/api/cities/health', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => controller.healthCheck(req, res));
  router.get('/api/cities/search/:query', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.search(req, res));

  // Rutas de ciudades
  router.get('/api/cities', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getAll(req, res));
  router.get('/api/cities/:id', requireRoles(UserRole.ADMINISTRADOR, UserRole.CLIENTE), (req: Request, res: Response) => controller.getById(req, res));
}
