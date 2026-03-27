/**
 * Tipos para generación de PDF de facturas electrónicas ecuatorianas
 */

export interface InvoiceXmlData {
  factura: {
    infoTributaria: InfoTributaria;
    infoFactura: InfoFactura;
    detalles: {
      detalle: Detalle | Detalle[];
    };
    infoAdicional?: {
      campoAdicional: CampoAdicional | CampoAdicional[];
    };
    totalConImpuestos?: {
      totalImpuesto: TotalImpuesto | TotalImpuesto[];
    };
  };
}

export interface InfoTributaria {
  ambiente: string;
  tipoEmision: string;
  razonSocial: string;
  nombreComercial?: string;
  ruc: string;
  claveAcceso: string;
  codDoc: string;
  estab: string;
  ptoEmi: string;
  secuencial: string;
  dirMatriz: string;
}

export interface InfoFactura {
  fechaEmision: string;
  dirEstablecimiento: string;
  contribuyenteEspecial?: string;
  obligadoContabilidad: string;
  tipoIdentificacionComprador: string;
  guiaRemision?: string;
  razonSocialComprador: string;
  identificacionComprador: string;
  direccionComprador?: string;
  totalSinImpuestos: string;
  totalDescuento: string;
  totalConImpuestos?: any;
  propina?: string;
  importeTotal: string;
  moneda?: string;
  pagos?: {
    pago: Pago | Pago[];
  };
}

export interface Detalle {
  codigoPrincipal: string;
  codigoAuxiliar?: string;
  descripcion: string;
  cantidad: string;
  precioUnitario: string;
  descuento: string;
  precioTotalSinImpuesto: string;
  impuestos?: {
    impuesto: Impuesto | Impuesto[];
  };
  unidadMedida?: string;
}

export interface Impuesto {
  codigo: string;
  codigoPorcentaje: string;
  tarifa: string;
  baseImponible: string;
  valor: string;
}

export interface TotalImpuesto {
  codigo: string;
  codigoPorcentaje: string;
  descuentoAdicional?: string;
  baseImponible: string;
  tarifa?: string;
  valor: string;
}

export interface Pago {
  formaPago: string;
  total: string;
  plazo?: string;
  unidadTiempo?: string;
}

export interface CampoAdicional {
  $: {
    nombre: string;
  };
  _: string;
}

export interface CompanyData {
  phone_number?: string;
  email?: string;
  website?: string;
  logo?: string;
}

export interface InvoiceRecord {
  authorization_number?: string;
  authorization_date?: string;
  company?: CompanyData;
}

