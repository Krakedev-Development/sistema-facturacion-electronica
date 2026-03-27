/**
 * Tipos para la API de generar XML de facturación electrónica
 * Basado en la documentación de la API
 */

export interface GenerateXmlRequest {
  payload: InvoicePayload;
  customer?: CustomerInfo;
  details?: ProductDetail[];
  paymentForms?: PaymentForm[];
  additionalAttributes?: AdditionalAttribute[];
}

export interface InvoicePayload {
  environmentType: string;
  sender: SenderInfo;
  voucher: VoucherInfo;
  customer?: CustomerInfo;
  details?: ProductDetail[];
  paymentForms?: PaymentForm[];
  additionalAttributes?: AdditionalAttribute[];
}

export interface SenderInfo {
  identification: string; // RUC del emisor (13 números)
  identificationType: string; // Tipo de identificación del emisor
  socialReason: string; // Razón social del emisor
  mainAddress: string; // Dirección matriz
  commercialName: string; // Nombre comercial
  specialContributor?: string; // Contribuyente especial (opcional)
  requiredAccounting: boolean; // Obligado a llevar contabilidad
}

export interface VoucherInfo {
  keyAccess: string; // Clave de acceso
  sequentialDocument: string; // Secuencial del documento (9 números)
  typeDocument: string; // Código tipo de comprobante
  addressEstablishment: string; // Dirección del establecimiento
  pointCode: string; // Punto de emisión (ej. 001)
  establishmentCode: string; // Código del establecimiento (ej. 001)
  remissionGuide?: string; // Guía de remisión (opcional)
  propina: number; // Propina
  totalSinImpuesto: number; // Total sin impuestos
  totalDiscount: number; // Total descuento
  total: number; // Total de la factura
}

export interface CustomerInfo {
  identification: string; // Identificación del cliente
  identificationType: string; // Tipo de identificación de cliente
  socialReason: string; // Razón social del cliente
  address: string; // Dirección del cliente
}

export interface ProductDetail {
  mainCode: string; // Código principal del producto
  auxiliaryCode?: string; // Código auxiliar del producto (opcional)
  description: string; // Descripción del producto/servicio
  unitValue: number; // Valor unitario
  amount: number; // Cantidad
  discount: number; // Descuento
  tariffCodeIva: string; // Código tarifa IVA
  valueIva: number; // Valor Calculado IVA
  subtotal: number; // Subtotal producto/servicio
  total: number; // Total producto/servicio
}

export interface PaymentForm {
  type: string; // Código Tipo forma de pago
  total: number; // Valor de la forma de pago
  timeUnit: string; // Unidad de tiempo (ej. días, meses)
  plazo: string; // Plazo (ej, 0)
}

export interface AdditionalAttribute {
  attribute: string; // Nombre
  value: string; // Valor
}

// Tipos para códigos y valores específicos
export type EnvironmentType = "1" | "2"; // 1: Pruebas, 2: Producción
export type DocumentType = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "16" | "17" | "18" | "19" | "20" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "30" | "31" | "32" | "33" | "34" | "35" | "36" | "37" | "38" | "39" | "40" | "41" | "42" | "43" | "44" | "45" | "46" | "47" | "48" | "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "57" | "58" | "59" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "68" | "69" | "70" | "71" | "72" | "73" | "74" | "75" | "76" | "77" | "78" | "79" | "80" | "81" | "82" | "83" | "84" | "85" | "86" | "87" | "88" | "89" | "90" | "91" | "92" | "93" | "94" | "95" | "96" | "97" | "98" | "99";
export type IdentificationType = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "16" | "17" | "18" | "19" | "20" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "30" | "31" | "32" | "33" | "34" | "35" | "36" | "37" | "38" | "39" | "40" | "41" | "42" | "43" | "44" | "45" | "46" | "47" | "48" | "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "57" | "58" | "59" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "68" | "69" | "70" | "71" | "72" | "73" | "74" | "75" | "76" | "77" | "78" | "79" | "80" | "81" | "82" | "83" | "84" | "85" | "86" | "87" | "88" | "89" | "90" | "91" | "92" | "93" | "94" | "95" | "96" | "97" | "98" | "99";
export type PaymentType = "01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "16" | "17" | "18" | "19" | "20" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "30" | "31" | "32" | "33" | "34" | "35" | "36" | "37" | "38" | "39" | "40" | "41" | "42" | "43" | "44" | "45" | "46" | "47" | "48" | "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "57" | "58" | "59" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "68" | "69" | "70" | "71" | "72" | "73" | "74" | "75" | "76" | "77" | "78" | "79" | "80" | "81" | "82" | "83" | "84" | "85" | "86" | "87" | "88" | "89" | "90" | "91" | "92" | "93" | "94" | "95" | "96" | "97" | "98" | "99";
export type VatTariffCode = "0" | "2" | "3" | "6" | "7" | "8" | "9" | "10" | "11" | "12" | "13" | "14" | "15" | "16" | "17" | "18" | "19" | "20" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28" | "29" | "30" | "31" | "32" | "33" | "34" | "35" | "36" | "37" | "38" | "39" | "40" | "41" | "42" | "43" | "44" | "45" | "46" | "47" | "48" | "49" | "50" | "51" | "52" | "53" | "54" | "55" | "56" | "57" | "58" | "59" | "60" | "61" | "62" | "63" | "64" | "65" | "66" | "67" | "68" | "69" | "70" | "71" | "72" | "73" | "74" | "75" | "76" | "77" | "78" | "79" | "80" | "81" | "82" | "83" | "84" | "85" | "86" | "87" | "88" | "89" | "90" | "91" | "92" | "93" | "94" | "95" | "96" | "97" | "98" | "99";
