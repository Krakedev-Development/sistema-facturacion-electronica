/**
 * Tipos para la API de recepción individual de comprobantes
 */

export interface ReceptionInvoiceRequest {
  payload: {
    // XML generado directamente (obligatorio para Flujo 2)
    xml: string;
    // RUC para obtener certificado de BD (obligatorio)
    ruc: string;
    // ID del establecimiento para actualizar seriales (obligatorio)
    establishment_id: string;
    // ID del punto de emisión (opcional)
    emission_point_id?: string;
    // Número de factura (opcional)
    invoiceNumber?: string;
  };
}

export interface ReceptionInvoiceResponse {
  code: number;
  status: "OK" | "ERROR";
  message: string;
  data?: {
    status: "RECIBIDA" | "DEVUELTA" | "ERROR";
    isFailCommunicationSri: boolean;
    keyAccess: string;
    invoiceNumber: string;
    historyInvoice: Array<{
      description: string;
      status: string;
      type: string;
      date: string;
      identificador?: string | null;
      origin: string;
      detalles?: string;
    }>;
  };
}
