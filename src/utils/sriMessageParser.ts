/**
 * Parser robusto para mensajes del SRI
 * Maneja tanto mensajes como objeto único como arrays
 */

export interface SRIMessage {
  identificador?: string;
  mensaje: string;
  tipo?: string;
  informacionAdicional?: string;
}

export interface SRIResponse {
  estado: string;
  mensajes: SRIMessage[];
  comprobantes?: Array<{
    claveAcceso: string;
    estado: string;
    mensajes: SRIMessage[];
  }>;
  // Propiedades específicas para autorización
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  comprobante?: string;
  rawResponse: any;
}

/**
 * Parsea mensajes del SRI de manera robusta
 * Soporta tanto mensajes como objeto único como arrays
 */
export function parseMensajes(rawResponse: any): SRIMessage[] {
  try {
    if (!rawResponse) return [];
    
    // Extraer la respuesta real del SRI
    const respuestaSRI = rawResponse.RespuestaRecepcionComprobante || 
                        rawResponse.RespuestaAutorizacionComprobante || 
                        rawResponse;
    
    if (!respuestaSRI) return [];
    
    const mensajes: SRIMessage[] = [];
    
    // Intentar extraer mensajes generales
    if (respuestaSRI.mensajes) {
      const mensajesRaw = respuestaSRI.mensajes.mensaje;
      if (mensajesRaw) {
        if (Array.isArray(mensajesRaw)) {
          // Caso: mensajes es un array
          mensajesRaw.forEach((msg: any) => {
            mensajes.push({
              identificador: msg.identificador || 'SIN_ID',
              mensaje: msg.mensaje || 'Mensaje sin contenido',
              tipo: msg.tipo || 'ERROR',
              informacionAdicional: msg.informacionAdicional || ''
            });
          });
        } else {
          // Caso: mensajes es un objeto único
          mensajes.push({
            identificador: mensajesRaw.identificador || 'SIN_ID',
            mensaje: mensajesRaw.mensaje || 'Mensaje sin contenido',
            tipo: mensajesRaw.tipo || 'ERROR',
            informacionAdicional: mensajesRaw.informacionAdicional || ''
          });
        }
      }
    }
    
    // Intentar extraer mensajes de comprobantes
    if (respuestaSRI.comprobantes && respuestaSRI.comprobantes.comprobante) {
      const comprobantes = Array.isArray(respuestaSRI.comprobantes.comprobante) 
        ? respuestaSRI.comprobantes.comprobante 
        : [respuestaSRI.comprobantes.comprobante];
      
      comprobantes.forEach((comp: any) => {
        if (comp.mensajes && comp.mensajes.mensaje) {
          const compMensajes = comp.mensajes.mensaje;
          if (Array.isArray(compMensajes)) {
            compMensajes.forEach((msg: any) => {
              mensajes.push({
                identificador: msg.identificador || 'COMP_SIN_ID',
                mensaje: msg.mensaje || 'Mensaje de comprobante sin contenido',
                tipo: msg.tipo || 'ERROR',
                informacionAdicional: msg.informacionAdicional || ''
              });
            });
          } else {
            mensajes.push({
              identificador: compMensajes.identificador || 'COMP_SIN_ID',
              mensaje: compMensajes.mensaje || 'Mensaje de comprobante sin contenido',
              tipo: compMensajes.tipo || 'ERROR',
              informacionAdicional: compMensajes.informacionAdicional || ''
            });
          }
        }
      });
    }
    
    // Intentar extraer mensajes de autorizaciones
    if (respuestaSRI.autorizaciones && respuestaSRI.autorizaciones.autorizacion) {
      const autorizaciones = Array.isArray(respuestaSRI.autorizaciones.autorizacion) 
        ? respuestaSRI.autorizaciones.autorizacion 
        : [respuestaSRI.autorizaciones.autorizacion];
      
      autorizaciones.forEach((auth: any) => {
        if (auth.mensajes && auth.mensajes.mensaje) {
          const authMensajes = auth.mensajes.mensaje;
          if (Array.isArray(authMensajes)) {
            authMensajes.forEach((msg: any) => {
              mensajes.push({
                identificador: msg.identificador || 'AUTH_SIN_ID',
                mensaje: msg.mensaje || 'Mensaje de autorización sin contenido',
                tipo: msg.tipo || 'ERROR',
                informacionAdicional: msg.informacionAdicional || ''
              });
            });
          } else {
            mensajes.push({
              identificador: authMensajes.identificador || 'AUTH_SIN_ID',
              mensaje: authMensajes.mensaje || 'Mensaje de autorización sin contenido',
              tipo: authMensajes.tipo || 'ERROR',
              informacionAdicional: authMensajes.informacionAdicional || ''
            });
          }
        }
      });
    }
    
    return mensajes;
    
  } catch (error) {
    console.error('❌ Error parseando mensajes del SRI:', error);
    return [];
  }
}

/**
 * Parsea una respuesta completa del SRI
 */
export function parseSRIResponse(rawResponse: any, operation: 'RECEPTION' | 'AUTHORIZATION'): SRIResponse {
  try {
    const respuestaSRI = rawResponse.RespuestaRecepcionComprobante || 
                        rawResponse.RespuestaAutorizacionComprobante || 
                        rawResponse;
    
    const estado = respuestaSRI.estado || 'DESCONOCIDO';
    const mensajes = parseMensajes(rawResponse);
    
    const response: SRIResponse = {
      estado,
      mensajes,
      rawResponse
    };
    
    // Extraer información específica según la operación
    if (operation === 'AUTHORIZATION') {
      if (respuestaSRI.numeroAutorizacion) {
        response.numeroAutorizacion = respuestaSRI.numeroAutorizacion;
      }
      if (respuestaSRI.fechaAutorizacion) {
        response.fechaAutorizacion = respuestaSRI.fechaAutorizacion;
      }
      if (respuestaSRI.comprobante) {
        response.comprobante = respuestaSRI.comprobante;
      }
    }
    
    return response;
    
  } catch (error) {
    console.error('❌ Error parseando respuesta del SRI:', error);
    return {
      estado: 'ERROR',
      mensajes: [{
        identificador: 'PARSE_ERROR',
        mensaje: 'Error parseando respuesta del SRI',
        tipo: 'ERROR',
        informacionAdicional: error instanceof Error ? error.message : 'Error desconocido'
      }],
      rawResponse
    };
  }
}

/**
 * Categoriza mensajes de error por tipo
 */
export function categorizeErrors(mensajes: SRIMessage[]): {
  xml: SRIMessage[];
  claveAcceso: SRIMessage[];
  firma: SRIMessage[];
  validacion: SRIMessage[];
  ambiente: SRIMessage[];
  comunicacion: SRIMessage[];
  otros: SRIMessage[];
} {
  const categorias = {
    xml: [] as SRIMessage[],
    claveAcceso: [] as SRIMessage[],
    firma: [] as SRIMessage[],
    validacion: [] as SRIMessage[],
    ambiente: [] as SRIMessage[],
    comunicacion: [] as SRIMessage[],
    otros: [] as SRIMessage[]
  };
  
  mensajes.forEach(mensaje => {
    const lowerMensaje = mensaje.mensaje.toLowerCase();
    
    if (lowerMensaje.includes('xml') || lowerMensaje.includes('estructura') || lowerMensaje.includes('formato')) {
      categorias.xml.push(mensaje);
    } else if (lowerMensaje.includes('clave') || lowerMensaje.includes('acceso') || lowerMensaje.includes('secuencial') || lowerMensaje.includes('duplicado')) {
      categorias.claveAcceso.push(mensaje);
    } else if (lowerMensaje.includes('firma') || lowerMensaje.includes('certificado') || lowerMensaje.includes('p12') || lowerMensaje.includes('ds:signature')) {
      categorias.firma.push(mensaje);
    } else if (lowerMensaje.includes('ruc') || lowerMensaje.includes('identificacion') || lowerMensaje.includes('fecha') || lowerMensaje.includes('impuesto')) {
      categorias.validacion.push(mensaje);
    } else if (lowerMensaje.includes('ambiente') || lowerMensaje.includes('prueba') || lowerMensaje.includes('produccion')) {
      categorias.ambiente.push(mensaje);
    } else if (lowerMensaje.includes('timeout') || lowerMensaje.includes('conexion') || lowerMensaje.includes('servicio') || lowerMensaje.includes('no disponible')) {
      categorias.comunicacion.push(mensaje);
    } else {
      categorias.otros.push(mensaje);
    }
  });
  
  return categorias;
}

/**
 * Genera un resumen de errores categorizados
 */
export function generateErrorSummary(mensajes: SRIMessage[]): string {
  if (mensajes.length === 0) {
    return 'No hay mensajes de error';
  }
  
  const categorias = categorizeErrors(mensajes);
  const categoriasConErrores = Object.entries(categorias)
    .filter(([_, errores]) => errores.length > 0)
    .map(([categoria, errores]) => `${categoria}: ${errores.length}`)
    .join(', ');
  
  return `${mensajes.length} errores en ${Object.values(categorias).filter(errores => errores.length > 0).length} categorías (${categoriasConErrores})`;
}

/**
 * Busca mensajes específicos por identificador
 */
export function findMessageByIdentificador(mensajes: SRIMessage[], identificador: string): SRIMessage | undefined {
  return mensajes.find(msg => msg.identificador === identificador);
}

/**
 * Busca mensajes por tipo
 */
export function findMessagesByType(mensajes: SRIMessage[], tipo: string): SRIMessage[] {
  return mensajes.filter(msg => msg.tipo === tipo);
}

/**
 * Valida que la respuesta del SRI tenga la estructura esperada
 */
export function validateSRIResponse(rawResponse: any): boolean {
  try {
    if (!rawResponse || typeof rawResponse !== 'object') {
      return false;
    }
    
    // Verificar que tenga al menos una de las estructuras esperadas
    const hasReception = !!rawResponse.RespuestaRecepcionComprobante;
    const hasAuthorization = !!rawResponse.RespuestaAutorizacionComprobante;
    const hasDirectState = !!rawResponse.estado;
    
    return hasReception || hasAuthorization || hasDirectState;
    
  } catch (error) {
    return false;
  }
}
