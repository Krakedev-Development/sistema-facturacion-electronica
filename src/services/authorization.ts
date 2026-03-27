import { createClient, Client } from "soap";
import { parseMensajes, parseSRIResponse, categorizeErrors, generateErrorSummary } from '../utils/sriMessageParser';

export type AuthorizationResponse = {
  estado: string;
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  comprobante?: string;
  mensajes?: Array<{
    identificador?: string;
    mensaje: string;
    tipo?: string;
    informacionAdicional?: string;
  }>;
  comprobantes?: Array<{
    claveAcceso: string;
    estado: string;
    mensajes?: Array<{
      identificador?: string;
      mensaje: string;
      tipo?: string;
      informacionAdicional?: string;
    }>;
  }>;
  rawResponse?: any;
};

export async function documentAuthorization(
  accessKey: string,
  authorizationUrl: string
): Promise<AuthorizationResponse> {
  try {
    console.info('🔍 Iniciando consulta de autorización en el SRI...');
    console.info(`🔑 Clave de acceso: ${accessKey}`);
    console.info(`🔗 URL de autorización: ${authorizationUrl}`);
    
    // Validar que la clave de acceso no esté vacía
    if (!accessKey || accessKey.trim().length === 0) {
      throw new Error('Clave de acceso vacía o inválida');
    }
    
    // Validar formato de clave de acceso (debe tener 49 caracteres)
    if (accessKey.length !== 49) {
      console.warn(`⚠️  Clave de acceso tiene ${accessKey.length} caracteres, se esperaban 49`);
    }
    
    let params = { claveAccesoComprobante: accessKey };

    const authorizationRequest = new Promise<AuthorizationResponse>((resolve, reject) => {
      createClient(authorizationUrl, (err: any, client: Client) => {
        if (err) {
          console.error('❌ Error al crear cliente SOAP:', err);
          reject(err);
          return;
        }
        
        console.info('✅ Cliente SOAP creado correctamente');
        console.info('📡 Enviando solicitud de autorización...');
        
        client.autorizacionComprobante(params, (err: any, result: unknown) => {
          if (err) {
            console.error('❌ Error en llamada SOAP autorizacionComprobante:', err);
            reject(err);
            return;
          }
          
          console.info('✅ Respuesta SOAP recibida');
          resolve(result as AuthorizationResponse);
        });
      });
    });

    const result = await authorizationRequest;
    
    // Log detallado de la respuesta
    console.info('📋 Respuesta completa del SRI:');
    console.info(JSON.stringify(result, null, 2));
    
    // Usar el nuevo parser robusto
    const parsedResponse = parseSRIResponse(result, 'AUTHORIZATION');
    
    // Extraer información estructurada
    const response: AuthorizationResponse = {
      estado: parsedResponse.estado,
      mensajes: parsedResponse.mensajes,
      comprobantes: parsedResponse.comprobantes,
      rawResponse: result
    };
    
    // Extraer información específica de autorización
    if (parsedResponse.numeroAutorizacion) {
      response.numeroAutorizacion = parsedResponse.numeroAutorizacion;
      console.info(`✅ Número de autorización: ${parsedResponse.numeroAutorizacion}`);
    }
    
    if (parsedResponse.fechaAutorizacion) {
      response.fechaAutorizacion = parsedResponse.fechaAutorizacion;
      console.info(`📅 Fecha de autorización: ${parsedResponse.fechaAutorizacion}`);
    }
    
    if (parsedResponse.comprobante) {
      response.comprobante = parsedResponse.comprobante;
      console.info(`📄 XML autorizado disponible: ${parsedResponse.comprobante.length} caracteres`);
    }
    
    // Log del estado principal
    if (parsedResponse.estado) {
      console.info(`📊 Estado de autorización: ${parsedResponse.estado}`);
    }
    
    // Log de mensajes parseados
    if (parsedResponse.mensajes && parsedResponse.mensajes.length > 0) {
      console.info(`📝 Mensajes encontrados: ${parsedResponse.mensajes.length}`);
      parsedResponse.mensajes.forEach((msg, index) => {
        console.info(`   📌 [${msg.identificador || `MSG_${index + 1}`}] ${msg.mensaje}`);
        if (msg.informacionAdicional) {
          console.info(`      ℹ️  Info adicional: ${msg.informacionAdicional}`);
        }
      });
    }
    
    // Log de comprobantes
    if (parsedResponse.comprobantes && parsedResponse.comprobantes.length > 0) {
      console.info(`📄 Comprobantes procesados: ${parsedResponse.comprobantes.length}`);
      parsedResponse.comprobantes.forEach((comp, index) => {
        console.info(`   📋 Comprobante ${index + 1}: ${comp.claveAcceso} - Estado: ${comp.estado}`);
        if (comp.mensajes && comp.mensajes.length > 0) {
          comp.mensajes.forEach((msg, msgIndex) => {
            console.info(`      📌 [${msg.identificador || `COMP_${index + 1}_MSG_${msgIndex + 1}`}] ${msg.mensaje}`);
            if (msg.informacionAdicional) {
              console.info(`         ℹ️  Info adicional: ${msg.informacionAdicional}`);
            }
          });
        }
      });
    }
    
    // Análisis de errores comunes si no está autorizado
    if (parsedResponse.estado !== 'AUTORIZADO') {
      console.warn('⚠️  Análisis de posibles causas del rechazo de autorización:');
      
      // Categorizar errores usando el nuevo parser
      const errorCategories = categorizeErrors(parsedResponse.mensajes);
      
      // Log de cada categoría de error
      Object.entries(errorCategories).forEach(([categoria, errores]) => {
        if (errores.length > 0) {
          console.error(`❌ Errores de ${categoria}:`);
          errores.forEach(error => {
            console.error(`   - [${error.identificador || 'SIN_ID'}] ${error.mensaje}`);
            if (error.informacionAdicional) {
              console.error(`     ℹ️  ${error.informacionAdicional}`);
            }
          });
        }
      });
      
      // Log de resumen de análisis
      const errorSummary = generateErrorSummary(parsedResponse.mensajes);
      console.warn(`⚠️  ${errorSummary}`);
      
      // Si no hay mensajes específicos, mostrar información general
      if (!parsedResponse.mensajes || parsedResponse.mensajes.length === 0) {
        console.error('❌ No se recibieron mensajes específicos del SRI');
        console.error('📋 Respuesta completa para análisis:', JSON.stringify(result, null, 2));
      }
    }
    
    return response;
    
  } catch (error) {
    console.error('❌ Error en documentAuthorization:', error);
    
    // Crear respuesta de error estructurada
    const errorResponse: AuthorizationResponse = {
      estado: 'ERROR',
      mensajes: [{
        identificador: 'ERROR_SISTEMA',
        mensaje: error instanceof Error ? error.message : 'Error desconocido en autorización',
        tipo: 'ERROR',
        informacionAdicional: 'Error interno del sistema durante la comunicación con el SRI'
      }],
      rawResponse: { error: error instanceof Error ? error.message : 'Error desconocido' }
    };
    
    return errorResponse;
  }
}
