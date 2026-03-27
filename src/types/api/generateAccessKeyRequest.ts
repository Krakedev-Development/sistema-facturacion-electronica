/**
 * Tipos para la API de generar clave de acceso
 */

export interface GenerateAccessKeyRequest {
  origin: string;
  usrRequest: string;
  ipRequest: string;
  transactionIde: string;
  payload: {
    ruc: string;                    // 13 dígitos
    codeDocumentType: string;       // 2 dígitos (01=factura, etc.)
    codeEnvironment: string;        // 1 dígito (1=pruebas, 2=producción)
    sequentialInvoice?: string;     // 9 dígitos - Opcional, se genera automáticamente si no se proporciona
    pointCode: string;              // 3 dígitos
    establishmentCode: string;      // 3 dígitos
    emissionDate: string;           // formato dd/mm/yyyy
  };
}

export interface GenerateAccessKeyResponse {
  code: string;
  status: "OK" | "ERROR";
  message: string;
  data?: string; // Clave de acceso de 49 dígitos
}
