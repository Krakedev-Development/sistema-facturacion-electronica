import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Servicio para manejo de establecimientos y puntos de emisión
 */
export class EstablishmentService {

  /**
   * Crea un nuevo establecimiento
   */
  async createEstablishment(data: {
    ruc: string;
    establishmentCode: string;
    pointCode: string;
    name: string;
    address: string;
    initialSerial?: number;
    description?: string;
  }): Promise<{
    id_establishment: string;
    ruc: string;
    establishmentCode: string;
    pointCode: string;
    name: string;
    address: string;
    currentSerial: number;
    initialSerial: number;
    isActive: boolean;
    createdAt: Date;
  }> {
    try {
      console.info(`🏢 Creando establecimiento: ${data.establishmentCode}-${data.pointCode} para RUC: ${data.ruc}`);

      // Validar que no exista ya
      const existing = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc: data.ruc,
            establishmentCode: data.establishmentCode,
            pointCode: data.pointCode
          }
        }
      });

      if (existing) {
        throw new Error(`Ya existe un establecimiento ${data.establishmentCode}-${data.pointCode} para el RUC ${data.ruc}`);
      }

      const establishment = await prisma.establishment.create({
        data: {
          ruc: data.ruc,
          establishmentCode: data.establishmentCode,
          pointCode: data.pointCode,
          name: data.name,
          address: data.address,
          currentSerial: data.initialSerial || 0,
          initialSerial: data.initialSerial || 0,
          description: data.description || `Establecimiento ${data.establishmentCode}-${data.pointCode}`
        },
        select: {
          id_establishment: true,
          ruc: true,
          establishmentCode: true,
          pointCode: true,
          name: true,
          address: true,
          currentSerial: true,
          initialSerial: true,
          isActive: true,
          createdAt: true
        }
      });

      console.info(`✅ Establecimiento creado: ${establishment.id_establishment}`);
      return establishment;

    } catch (error) {
      console.error('❌ Error creando establecimiento:', error);
      throw error;
    }
  }

  /**
   * Obtiene el siguiente número serial para un establecimiento
   */
  async getNextSerial(ruc: string, establishmentCode: string, pointCode: string): Promise<string> {
    try {
      console.info(`🔢 Obteniendo siguiente serial para: ${ruc}-${establishmentCode}-${pointCode}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      if (!establishment.isActive) {
        throw new Error(`El establecimiento ${establishmentCode}-${pointCode} está inactivo`);
      }

      // Incrementar serial
      const newSerial = establishment.currentSerial + 1;

      // Actualizar en base de datos
      await prisma.establishment.update({
        where: {
          id_establishment: establishment.id_establishment
        },
        data: {
          currentSerial: newSerial
        }
      });

      // Formatear a 9 dígitos con ceros a la izquierda
      const formattedSerial = newSerial.toString().padStart(9, '0');

      console.info(`✅ Serial generado: ${formattedSerial} (siguiente será: ${newSerial + 1})`);
      return formattedSerial;

    } catch (error) {
      console.error('❌ Error obteniendo serial:', error);
      throw error;
    }
  }

  /**
   * Obtiene el serial actual sin incrementarlo
   */
  async getCurrentSerial(ruc: string, establishmentCode: string, pointCode: string): Promise<string> {
    try {
      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      return establishment.currentSerial.toString().padStart(9, '0');
    } catch (error) {
      console.error('❌ Error obteniendo serial actual:', error);
      throw error;
    }
  }

  /**
   * Configura el serial inicial para un establecimiento
   */
  async setInitialSerial(ruc: string, establishmentCode: string, pointCode: string, initialValue: number): Promise<void> {
    try {
      console.info(`🎯 Configurando serial inicial: ${initialValue} para ${ruc}-${establishmentCode}-${pointCode}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      await prisma.establishment.update({
        where: {
          id_establishment: establishment.id_establishment
        },
        data: {
          currentSerial: initialValue - 1, // El siguiente será initialValue
          initialSerial: initialValue - 1
        }
      });

      console.info(`✅ Serial inicial configurado. Próximo serial será: ${initialValue}`);
    } catch (error) {
      console.error('❌ Error configurando serial inicial:', error);
      throw error;
    }
  }

  /**
   * Resetea el serial a 0
   */
  async resetSerial(ruc: string, establishmentCode: string, pointCode: string): Promise<void> {
    try {
      console.info(`🔄 Reseteando serial para: ${ruc}-${establishmentCode}-${pointCode}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      await prisma.establishment.update({
        where: {
          id_establishment: establishment.id_establishment
        },
        data: {
          currentSerial: 0
        }
      });

      console.info(`✅ Serial reseteado. Próximo serial será: 1`);
    } catch (error) {
      console.error('❌ Error reseteando serial:', error);
      throw error;
    }
  }

  /**
   * Lista todos los establecimientos de un RUC
   */
  async listEstablishmentsByRuc(ruc: string): Promise<Array<{
    id_establishment: string;
    establishmentCode: string;
    pointCode: string;
    name: string;
    address: string;
    currentSerial: number;
    initialSerial: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }>> {
    try {
      console.info(`📋 Listando establecimientos para RUC: ${ruc}`);

      const establishments = await prisma.establishment.findMany({
        where: {
          ruc
        },
        select: {
          id_establishment: true,
          establishmentCode: true,
          pointCode: true,
          name: true,
          address: true,
          currentSerial: true,
          initialSerial: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: [
          { establishmentCode: 'asc' },
          { pointCode: 'asc' }
        ]
      });

      console.info(`✅ Encontrados ${establishments.length} establecimientos`);
      return establishments;

    } catch (error) {
      console.error('❌ Error listando establecimientos:', error);
      throw error;
    }
  }

  /**
   * Obtiene un establecimiento específico
   */
  async getEstablishment(ruc: string, establishmentCode: string, pointCode: string): Promise<{
    id_establishment: string;
    ruc: string;
    establishmentCode: string;
    pointCode: string;
    name: string;
    address: string;
    currentSerial: number;
    initialSerial: number;
    isActive: boolean;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
  } | null> {
    try {
      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      return establishment;
    } catch (error) {
      console.error('❌ Error obteniendo establecimiento:', error);
      throw error;
    }
  }

  /**
   * Activa/desactiva un establecimiento
   */
  async toggleEstablishmentStatus(ruc: string, establishmentCode: string, pointCode: string, isActive: boolean): Promise<void> {
    try {
      console.info(`${isActive ? '🔓 Activando' : '🔒 Desactivando'} establecimiento: ${ruc}-${establishmentCode}-${pointCode}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      await prisma.establishment.update({
        where: {
          id_establishment: establishment.id_establishment
        },
        data: {
          isActive
        }
      });

      console.info(`✅ Establecimiento ${isActive ? 'activado' : 'desactivado'}`);
    } catch (error) {
      console.error('❌ Error cambiando estado del establecimiento:', error);
      throw error;
    }
  }

  /**
   * Elimina un establecimiento
   */
  async deleteEstablishment(ruc: string, establishmentCode: string, pointCode: string): Promise<void> {
    try {
      console.info(`🗑️ Eliminando establecimiento: ${ruc}-${establishmentCode}-${pointCode}`);

      const establishment = await prisma.establishment.findUnique({
        where: {
          ruc_establishmentCode_pointCode: {
            ruc,
            establishmentCode,
            pointCode
          }
        }
      });

      if (!establishment) {
        throw new Error(`No se encontró establecimiento ${establishmentCode}-${pointCode} para RUC ${ruc}`);
      }

      await prisma.establishment.delete({
        where: {
          id_establishment: establishment.id_establishment
        }
      });

      console.info(`✅ Establecimiento eliminado`);
    } catch (error) {
      console.error('❌ Error eliminando establecimiento:', error);
      throw error;
    }
  }
}

/**
 * Instancia singleton del servicio
 */
export const establishmentService = new EstablishmentService();
