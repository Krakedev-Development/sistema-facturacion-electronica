/**
 * Tipos para la respuesta de la API de generar XML
 */

export interface GenerateXmlResponse {
  code: number; // Código HTTP estándar (200, 0)
  status: "OK" | "ERROR"; // Estado de la operación
  message: string; // Mensaje informativo
  data: string; // Documento XML generado
}

export interface ApiErrorResponse {
  code: number;
  status: "ERROR";
  message: string;
  data?: any;
}

// Códigos de respuesta estándar
export enum ResponseCode {
  SUCCESS = 200,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  INTERNAL_SERVER_ERROR = 500,
  VALIDATION_ERROR = 422
}

// Mensajes de respuesta estándar
export const ResponseMessages = {
  XML_GENERATED_SUCCESS: "Xml generado correctamente",
  INVALID_REQUEST: "Solicitud inválida",
  VALIDATION_ERROR: "Error de validación en los campos",
  INTERNAL_ERROR: "Error interno del servidor",
  UNAUTHORIZED: "No autorizado",
  FORBIDDEN: "Acceso denegado"
} as const;
