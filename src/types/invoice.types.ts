// Tipos para el sistema de facturación

export interface InvoiceCreateRequest {
  establishment_id: string;
  payload: {
    environmentType: string;
    sender: {
      identification: string;
      identificationType: string;
      socialReason: string;
      mainAddress: string;
      specialContributor?: string;
      requiredAccounting: boolean;
    };
    voucher: {
      keyAccess: string;
      sequentialDocument: string;
      typeDocument: string;
      addressEstablishment: string;
      pointCode: string;
      establishmentCode: string;
      propina: number;
      totalSinImpuesto: number;
      totalDiscount: number;
      total: number;
    };
    customer: {
      identification: string;
      identificationType: string;
      socialReason: string;
      address: string;
    };
    details: InvoiceDetail[];
    paymentForms: PaymentForm[];
    additionalAttributes?: AdditionalAttribute[];
  };
}

export interface InvoiceDetail {
  mainCode: string;
  auxiliaryCode?: string;
  description: string;
  unitValue: number;
  amount: number;
  discount: number;
  tariffCodeIva: string;
  valueIva: number;
  subtotal: number;
  total: number;
}

export interface PaymentForm {
  type: string;
  total: number;
  timeUnit: string;
  plazo: string;
}

export interface AdditionalAttribute {
  attribute: string;
  value: string;
}

export interface InvoiceProcessingResult {
  success: boolean;
  invoice: any;
  signed_xml?: string;
  authorized_xml?: string;
  authorization_number?: string;
  authorization_date?: string;
  status: string;
  message: string;
}

