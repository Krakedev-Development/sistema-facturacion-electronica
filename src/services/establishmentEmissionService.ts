import { PrismaClient } from '@prisma/client';

/**
 * Servicio para gestión de Establecimientos y Puntos de Emisión
 * Maneja la lógica de negocio según las reglas del SRI Ecuador
 */
export class EstablishmentEmissionService {
  private prisma = new PrismaClient();

  /**
   * Crear establecimiento y punto de emisión según las reglas del SRI
   * @param data Datos del establecimiento y punto de emisión
   * @returns Resultado de la operación
   */
  async createEstablishmentWithEmissionPoint(data: {
    company_id: string;
    establishment_code: string;
    establishment_name: string;
    establishment_address: string;
    establishment_regime?: string;
    establishment_phone_number?: string;
    establishment_email?: string;
    establishment_logo_url?: string;
    emission_code: string;
    emission_name: string;
    initial_serial: string;
    current_serial: string;
  }) {
    console.log('🏢 Iniciando creación de establecimiento con punto de emisión...');
    console.log('📝 Datos recibidos:', data);

    // Validaciones de entrada
    this.validateInputData(data);

    // Ejecutar en transacción
    return await this.prisma.$transaction(async (prisma) => {
      // Paso 1: Verificar/crear establecimiento
      const establishment = await this.handleEstablishment(prisma, data);

      // Paso 2: Crear punto de emisión
      const emissionPoint = await this.handleEmissionPoint(prisma, establishment.id_establishment, data);

      console.log(`✅ Establecimiento procesado: ${establishment.name} (${establishment.establishment_number})`);
      console.log(`✅ Punto de emisión creado: ${emissionPoint.name} (${emissionPoint.emission_number})`);

      return {
        establishment,
        emissionPoint,
        isNewEstablishment: establishment.created_at.getTime() === establishment.updated_at.getTime()
      };
    });
  }

  /**
   * Validar datos de entrada según reglas del SRI
   */
  private validateInputData(data: any): void {
    // Validar campos obligatorios
    const requiredFields = [
      'company_id', 'establishment_code', 'establishment_name', 'establishment_address',
      'emission_code', 'emission_name', 'initial_serial', 'current_serial'
    ];

    for (const field of requiredFields) {
      if (!data[field]) {
        throw new Error(`${field} es obligatorio`);
      }
    }

    // Validar formato de códigos (3 dígitos numéricos)
    const codeRegex = /^[0-9]{3}$/;
    
    if (!codeRegex.test(data.establishment_code)) {
      throw new Error('establishment_code debe ser un string de exactamente 3 dígitos numéricos (ej: "001")');
    }

    if (!codeRegex.test(data.emission_code)) {
      throw new Error('emission_code debe ser un string de exactamente 3 dígitos numéricos (ej: "001")');
    }

    // Validar formato de seriales (9 dígitos)
    const serialRegex = /^[0-9]{9}$/;
    
    if (!serialRegex.test(data.initial_serial)) {
      throw new Error('initial_serial debe ser un string de exactamente 9 dígitos numéricos (ej: "000000001")');
    }

    if (!serialRegex.test(data.current_serial)) {
      throw new Error('current_serial debe ser un string de exactamente 9 dígitos numéricos (ej: "000000001")');
    }

    // Validar que current_serial >= initial_serial
    const initialNum = parseInt(data.initial_serial);
    const currentNum = parseInt(data.current_serial);
    
    if (currentNum < initialNum) {
      throw new Error('current_serial no puede ser menor que initial_serial');
    }
  }

  /**
   * Manejar establecimiento (crear si no existe, usar existente si ya existe)
   */
  private async handleEstablishment(prisma: any, data: any) {
    console.log(`🔍 Verificando establecimiento con código ${data.establishment_code} para empresa ${data.company_id}`);

    // Verificar que la empresa existe
    const company = await prisma.company.findUnique({
      where: { id_company: data.company_id },
      select: { id_company: true, business_name: true }
    });

    if (!company) {
      throw new Error('Empresa no encontrada');
    }

    console.log(`✅ Empresa encontrada: ${company.business_name}`);

    // Buscar establecimiento existente
    const existingEstablishment = await prisma.establishment.findFirst({
      where: {
        company_id: data.company_id,
        establishment_number: data.establishment_code
      }
    });

    if (existingEstablishment) {
      console.log(`📋 Establecimiento existente encontrado: ${existingEstablishment.name} (${existingEstablishment.establishment_number})`);
      return existingEstablishment;
    }

    // Crear nuevo establecimiento
    console.log(`🆕 Creando nuevo establecimiento: ${data.establishment_name} (${data.establishment_code})`);
    
    const newEstablishment = await prisma.establishment.create({
      data: {
        company_id: data.company_id,
        establishment_number: data.establishment_code,
        name: data.establishment_name,
        address: data.establishment_address,
        regime: data.establishment_regime || "RÉGIMEN GENERAL",
        phone_number: data.establishment_phone_number,
        email: data.establishment_email,
        logo_url: data.establishment_logo_url,
        is_active: true
      }
    });

    console.log(`✅ Establecimiento creado: ${newEstablishment.name} (${newEstablishment.id_establishment})`);
    return newEstablishment;
  }

  /**
   * Manejar punto de emisión (crear con validaciones)
   */
  private async handleEmissionPoint(prisma: any, establishmentId: string, data: any) {
    console.log(`🔍 Verificando punto de emisión con código ${data.emission_code} para establecimiento ${establishmentId}`);

    // Verificar que no existe un punto de emisión con el mismo código en este establecimiento
    const existingEmissionPoint = await prisma.emissionPoint.findFirst({
      where: {
        establishment_id: establishmentId,
        emission_number: data.emission_code
      }
    });

    if (existingEmissionPoint) {
      throw new Error(`Ya existe un punto de emisión con el código ${data.emission_code} en este establecimiento`);
    }

    // Crear nuevo punto de emisión
    console.log(`🆕 Creando nuevo punto de emisión: ${data.emission_name} (${data.emission_code})`);
    
    const newEmissionPoint = await prisma.emissionPoint.create({
      data: {
        establishment_id: establishmentId,
        emission_number: data.emission_code,
        name: data.emission_name,
        initial_serial: data.initial_serial,
        current_serial: data.current_serial,
        is_active: true
      }
    });

    console.log(`✅ Punto de emisión creado: ${newEmissionPoint.name} (${newEmissionPoint.id_emission_point})`);
    return newEmissionPoint;
  }

  /**
   * Obtener información completa de un establecimiento con sus puntos de emisión
   */
  async getEstablishmentWithEmissionPoints(establishmentId: string) {
    const establishment = await this.prisma.establishment.findUnique({
      where: { id_establishment: establishmentId },
      include: {
        company: {
          select: {
            id_company: true,
            business_name: true,
            ruc: true
          }
        },
        emission_points: {
          orderBy: { emission_number: 'asc' }
        }
      }
    });

    if (!establishment) {
      throw new Error('Establecimiento no encontrado');
    }

    return establishment;
  }

  /**
   * Validar numeración de comprobantes según formato SRI
   * Formato: ESTABLECIMIENTO-PUNTOEMISION-SECUENCIAL
   */
  validateInvoiceNumbering(establishmentCode: string, emissionCode: string, sequential: string): boolean {
    const establishmentRegex = /^[0-9]{3}$/;
    const emissionRegex = /^[0-9]{3}$/;
    const sequentialRegex = /^[0-9]{9}$/;

    return establishmentRegex.test(establishmentCode) && 
           emissionRegex.test(emissionCode) && 
           sequentialRegex.test(sequential);
  }

  /**
   * Generar siguiente número secuencial para un punto de emisión
   */
  async getNextSequential(emissionPointId: string): Promise<string> {
    const emissionPoint = await this.prisma.emissionPoint.findUnique({
      where: { id_emission_point: emissionPointId },
      select: { current_serial: true }
    });

    if (!emissionPoint) {
      throw new Error('Punto de emisión no encontrado');
    }

    const nextSequential = parseInt(emissionPoint.current_serial) + 1;
    return nextSequential.toString().padStart(9, '0');
  }

  /**
   * Actualizar secuencial actual de un punto de emisión
   */
  async updateCurrentSerial(emissionPointId: string, newSerial: string): Promise<void> {
    const serialRegex = /^[0-9]{9}$/;
    if (!serialRegex.test(newSerial)) {
      throw new Error('newSerial debe ser un string de exactamente 9 dígitos numéricos');
    }

    await this.prisma.emissionPoint.update({
      where: { id_emission_point: emissionPointId },
      data: { current_serial: newSerial }
    });
  }
}
