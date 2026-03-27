import { generateInvoiceXml, generateInvoice } from "../services/generateInvoice";
import { signXml, verifySignatureLocally, prepareXmlForSending, generateDebugReport } from "../services/signing";
import { SriReceptionService } from "../services/reception";
import { documentAuthorization, AuthorizationResponse } from "../services/authorization";
import { loggingService } from "../services/loggingService";

export interface BuildAndSignResult {
  invoice: any;
  accessKey: string;
  xml: string;
  signedXml: string;
}

export interface SendReceptionResult {
  estado: string;
  mensajes?: Array<{
    identificador?: string;
    mensaje: string;
    tipo?: string;
    informacionAdicional?: string;
  }>;
  comprobantes?: Array<{
    claveAcceso: string;
    mensajes?: Array<{
      identificador?: string;
      mensaje: string;
      tipo?: string;
      informacionAdicional?: string;
    }>;
  }>;
  rawResponse?: any;
}

export interface GetAuthorizationResult {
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
}

/**
 * Construye y firma una factura con validaciones locales
 */
export async function buildAndSign(invoiceData: any): Promise<BuildAndSignResult> {
  try {
    console.info('🚀 Iniciando construcción y firma de factura...');
    
    // Paso 1: Generar XML de la factura
    console.info('📋 Paso 1: Generando XML de la factura...');
    const { invoice, accessKey, xml } = await generateInvoice(invoiceData);
    
    // Verificar que el XML tenga el atributo id="comprobante"
    if (!xml.includes('id="comprobante"')) {
      throw new Error('El XML generado debe tener id="comprobante" en el elemento factura');
    }
    
    console.info(`✅ XML generado: ${xml.length} caracteres`);
    console.info(`🔑 Clave de acceso: ${accessKey}`);
    
    // Paso 2: Firmar el XML
    console.info('🔐 Paso 2: Firmando XML con XAdES-BES...');
    
    // Obtener certificado P12
    const certPath = process.env.CERT_URL_OR_PATH;
    console.info(`🔑 Certificado: ${certPath}`);
    const certPassword = process.env.CERT_PASSWORD;
    
    if (!certPath || !certPassword) {
      throw new Error('Variables de entorno CERT_URL_OR_PATH y CERT_PASSWORD son requeridas');
    }
    
    // Firmar XML
    const signedXml = await signXml(
      await getP12Data(certPath),
      certPassword,
      xml
    );
    
    console.info(`✅ XML firmado: ${signedXml.length} caracteres`);
    
    // Paso 3: Verificar firma localmente
    console.info('🔍 Paso 3: Verificando firma localmente...');
    const signatureValid = await verifySignatureLocally(signedXml);
    
    if (!signatureValid) {
      throw new Error('La verificación local de la firma falló. Revisa los logs para más detalles.');
    }
    
    console.info('✅ Verificación local de firma exitosa');
    
    // Paso 4: Preparar XML para envío (sin alteraciones)
    console.info('📤 Paso 4: Preparando XML para envío...');
    const xmlParaEnviar = prepareXmlForSending(signedXml);
    
    // Generar reporte de debug
    generateDebugReport();
    
    console.info('🎯 Factura construida y firmada exitosamente');
    
    return {
      invoice,
      accessKey,
      xml,
      signedXml: xmlParaEnviar
    };
    
  } catch (error) {
    console.error('❌ Error en buildAndSign:', error);
    throw error;
  }
}

/**
 * Envía XML firmado al SRI para recepción
 */
export async function sendReception(signedXml: string): Promise<SendReceptionResult> {
  try {
    console.info('📤 Enviando XML al SRI para recepción...');
    
    // Verificar que el XML esté firmado
    if (!signedXml.includes('<ds:Signature')) {
      throw new Error('El XML debe estar firmado antes de enviarlo al SRI');
    }
    
    // Verificar que tenga el atributo id="comprobante"
    if (!signedXml.includes('id="comprobante"')) {
      throw new Error('El XML debe tener id="comprobante" en el elemento factura');
    }
    
    const receptionUrl = process.env.SRI_RECEPTION_URL;
    if (!receptionUrl) {
      throw new Error('Variable de entorno SRI_RECEPTION_URL es requerida');
    }
    
    // Enviar al SRI
    const sriService = new SriReceptionService();
    const result = await sriService.sendComprobanteToSri(signedXml, extractClaveAcceso(signedXml), '', '');
    
    // Log detallado usando el servicio de logging
    await loggingService.logSRIResponse(
      'RECEPTION',
      extractClaveAcceso(signedXml),
      result.estado,
      result.mensajes?.map((m: any) => m.mensaje) || [],
      result.rawResponse
    );
    
    return result;
    
  } catch (error) {
    console.error('❌ Error en sendReception:', error);
    
    // Crear respuesta de error estructurada
    const errorResult: SendReceptionResult = {
      estado: 'ERROR',
      mensajes: [{
        identificador: 'ERROR_SISTEMA',
        mensaje: error instanceof Error ? error.message : 'Error desconocido en recepción',
        tipo: 'ERROR',
        informacionAdicional: 'Error interno del sistema durante la comunicación con el SRI'
      }],
      rawResponse: { error: error instanceof Error ? error.message : 'Error desconocido' }
    };
    
    return errorResult;
  }
}

/**
 * Consulta autorización del SRI
 */
export async function getAuthorization(accessKey: string): Promise<GetAuthorizationResult> {
  try {
    console.info('🔍 Consultando autorización en el SRI...');
    
    // Validar clave de acceso
    if (!accessKey || accessKey.trim().length === 0) {
      throw new Error('Clave de acceso es requerida');
    }
    
    if (accessKey.length !== 49) {
      console.warn(`⚠️  Clave de acceso tiene ${accessKey.length} caracteres, se esperaban 49`);
    }
    
    const authorizationUrl = process.env.SRI_AUTHORIZATION_URL;
    if (!authorizationUrl) {
      throw new Error('Variable de entorno SRI_AUTHORIZATION_URL es requerida');
    }
    
    // Consultar autorización
    const result = await documentAuthorization(accessKey, authorizationUrl);
    
    // Log detallado usando el servicio de logging
    await loggingService.logSRIResponse(
      'AUTHORIZATION',
      accessKey,
      result.estado,
      result.mensajes?.map(m => m.mensaje) || [],
      result.rawResponse
    );
    
    return result;
    
  } catch (error) {
    console.error('❌ Error en getAuthorization:', error);
    
    // Crear respuesta de error estructurada
    const errorResult: GetAuthorizationResult = {
      estado: 'ERROR',
      mensajes: [{
        identificador: 'ERROR_SISTEMA',
        mensaje: error instanceof Error ? error.message : 'Error desconocido en autorización',
        tipo: 'ERROR',
        informacionAdicional: 'Error interno del sistema durante la comunicación con el SRI'
      }],
      rawResponse: { error: error instanceof Error ? error.message : 'Error desconocido' }
    };
    
    return errorResult;
  }
}

/**
 * Función auxiliar para obtener datos del certificado P12
 */
async function getP12Data(certPath: string): Promise<ArrayBuffer> {
  if (certPath.startsWith('http://') || certPath.startsWith('https://')) {
    const response = await fetch(certPath);
    if (!response.ok) {
      throw new Error(`Error al descargar certificado: ${response.statusText}`);
    }
    return await response.arrayBuffer();
  } else {
    // Leer archivo local
    const fs = await import('fs');
    const buffer = fs.readFileSync(certPath);
    return buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
  }
}

/**
 * Función auxiliar para extraer clave de acceso del XML
 */
function extractClaveAcceso(xml: string): string {
  const match = xml.match(/claveAcceso="([^"]+)"/);
  return match ? match[1] : 'SIN_CLAVE';
}

// Exportar funciones para compatibilidad
export { generateInvoiceXml, generateInvoice };
