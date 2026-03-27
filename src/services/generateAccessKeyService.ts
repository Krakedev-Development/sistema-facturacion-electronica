import { generateAccessKey } from '../utils/utils';
import { GenerateAccessKeyRequest, GenerateAccessKeyResponse } from '../types/api';

/**
 * Servicio para generar clave de acceso
 */
export class GenerateAccessKeyService {
  
  /**
   * Genera una clave de acceso válida para el SRI
   */
  async generateAccessKey(request: any): Promise<GenerateAccessKeyResponse> {
    try {
      console.info('🔑 Iniciando generación de clave de acceso...');
      
      // Detectar si viene con wrapper o es JSON directo
      let payload = request;
      if (request.payload) {
        // Formato antiguo con wrapper
        payload = request.payload;
        console.info('📦 Formato detectado: Con wrapper');
      } else {
        // Formato nuevo directo
        console.info('📦 Formato detectado: JSON directo');
      }
      
      // Usar secuencial proporcionado (requerido)
      const sequentialInvoice = payload.sequentialInvoice;
      if (!sequentialInvoice) {
        throw new Error('El campo sequentialInvoice es obligatorio');
      }
      
      console.info(`📊 Datos recibidos: RUC=${payload.ruc}, Secuencial=${sequentialInvoice}`);

      // Validar datos de entrada
      this.validateRequest(payload);

      // Usar fecha actual si no se proporciona
      let emissionDate: Date;
      if (payload.emissionDate) {
        // Parsear fecha de emisión proporcionada
        const [day, month, year] = payload.emissionDate.split('/');
        emissionDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        // Validar que la fecha sea válida
        if (isNaN(emissionDate.getTime())) {
          throw new Error('Formato de fecha inválido. Debe ser DD/MM/YYYY');
        }
        console.info(`📅 Usando fecha proporcionada: ${payload.emissionDate}`);
      } else {
        // Usar fecha actual
        emissionDate = new Date();
        console.info(`📅 Usando fecha actual: ${emissionDate.toLocaleDateString('es-ES')}`);
      }

      // Generar clave de acceso
      const accessKey = generateAccessKey({
        date: emissionDate,
        codDoc: payload.codeDocumentType,
        ruc: payload.ruc,
        environment: payload.codeEnvironment,
        establishment: payload.establishmentCode,
        emissionPoint: payload.pointCode,
        sequential: sequentialInvoice, // Usar el secuencial (automático o proporcionado)
      });

      console.info('✅ Clave de acceso generada exitosamente');
      console.info(`🔑 Clave generada: ${accessKey}`);

      return {
        code: "200",
        status: "OK",
        message: "Proceso ejecutado correctamente",
        data: accessKey
      };

    } catch (error) {
      console.error('❌ Error generando clave de acceso:', error);
      
      return {
        code: "400",
        status: "ERROR",
        message: error instanceof Error ? error.message : "Error interno del servidor"
      };
    }
  }

  /**
   * Valida los datos de entrada
   */
  private validateRequest(request: any): void {
    const errors: string[] = [];

    // Validar RUC (13 dígitos) - Campo obligatorio
    if (!request.ruc) {
      errors.push("El campo ruc es obligatorio");
    } else if (!/^\d{13}$/.test(request.ruc)) {
      errors.push("El campo ruc debe contener 13 números");
    }

    // Validar tipo de documento (2 dígitos) - Campo obligatorio
    if (!request.codeDocumentType) {
      errors.push("El campo codeDocumentType es obligatorio");
    } else if (!/^\d{2}$/.test(request.codeDocumentType)) {
      errors.push("El campo codeDocumentType debe contener 2 dígitos");
    }

    // Validar ambiente (1 dígito) - Campo obligatorio
    if (!request.codeEnvironment) {
      errors.push("El campo codeEnvironment es obligatorio");
    } else if (!/^[12]$/.test(request.codeEnvironment)) {
      errors.push("El campo codeEnvironment debe ser 1 (pruebas) o 2 (producción)");
    }

    // Validar secuencial (9 dígitos) - Campo obligatorio
    if (!request.sequentialInvoice) {
      errors.push("El campo sequentialInvoice es obligatorio");
    } else if (!/^\d{9}$/.test(request.sequentialInvoice)) {
      errors.push("El campo sequentialInvoice debe contener 9 dígitos");
    }

    // Validar código de punto (3 dígitos) - Campo obligatorio
    if (!request.pointCode) {
      errors.push("El campo pointCode es obligatorio");
    } else if (!/^\d{3}$/.test(request.pointCode)) {
      errors.push("El campo pointCode debe contener 3 dígitos");
    }

    // Validar código de establecimiento (3 dígitos) - Campo obligatorio
    if (!request.establishmentCode) {
      errors.push("El campo establishmentCode es obligatorio");
    } else if (!/^\d{3}$/.test(request.establishmentCode)) {
      errors.push("El campo establishmentCode debe contener 3 dígitos");
    }

    // Validar fecha de emisión (opcional, si se proporciona debe tener formato correcto)
    if (request.emissionDate && !/^\d{2}\/\d{2}\/\d{4}$/.test(request.emissionDate)) {
      errors.push("El campo emissionDate debe tener formato DD/MM/YYYY");
    }

    if (errors.length > 0) {
      throw new Error(`Ocurrió un error al validar los valores de entrada: ${errors.join(', ')}`);
    }
  }
}
