/**
 * Tipos para la API de firmar XML
 * Basado en la documentación de la API
 */

export interface SignXmlRequest {
  xml: File; // Archivo XML a firmar
  signature: File; // Certificado digital en formato .p12
  password: string; // Contraseña del certificado digital
}

export interface SignXmlResponse {
  code: number; // Código HTTP estándar (200, 0)
  status: "OK" | "ERROR"; // Estado de la operación
  message: string; // Mensaje informativo del resultado
  data: SignXmlData;
}

export interface SignXmlData {
  typeSignatureXades: string; // Tipo de firma aplicada (XADES-BES)
  versionSchema: string; // Versión del esquema utilizado para firmar el XML (1.3.2)
  xmlSigned: string; // XML firmado digitalmente
  listErrors: any[]; // Lista de errores
  listErrorsTechnical: string; // Lista de errores técnicos
}

export interface SignXmlErrorResponse {
  code: number;
  status: "ERROR";
  message: string;
  data?: {
    listErrors: any[];
    listErrorsTechnical: string;
  };
}

// Códigos de respuesta específicos para firma
export enum SignResponseCode {
  SUCCESS = 200,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  INTERNAL_SERVER_ERROR = 500,
  INVALID_CERTIFICATE = 422,
  INVALID_XML = 422,
  SIGNING_ERROR = 500
}

// Mensajes de respuesta estándar para firma
export const SignResponseMessages = {
  DOCUMENT_SIGNED_SUCCESS: "Documento firmado correctamente",
  INVALID_REQUEST: "Solicitud inválida",
  INVALID_CERTIFICATE: "Certificado digital inválido",
  INVALID_XML: "Archivo XML inválido",
  INVALID_PASSWORD: "Contraseña del certificado incorrecta",
  SIGNING_ERROR: "Error durante el proceso de firma",
  INTERNAL_ERROR: "Error interno del servidor",
  UNAUTHORIZED: "No autorizado",
  FORBIDDEN: "Acceso denegado"
} as const;

// Tipos de firma soportados
export type SignatureType = "XAdES-BES" | "XAdES-T" | "XAdES-LT" | "XAdES-LTA";

// Versiones de esquema soportadas
export type SchemaVersion = "1.3.2" | "1.3.1" | "1.2.1";
