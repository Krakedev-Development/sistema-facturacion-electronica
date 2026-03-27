import { generateInvoice } from './generateInvoice';
import { InvoiceInput } from '../baseData/invoice/invoice';
import { 
  GenerateXmlRequest, 
  GenerateXmlResponse, 
  ResponseCode, 
  ResponseMessages,
  ApiErrorResponse 
} from '../types/api';

/**
 * Servicio para generar XML a partir del formato de la API externa
 */
export class GenerateXmlService {
  
  /**
   * Genera XML a partir del request de la API externa
   */
  async generateXml(request: GenerateXmlRequest): Promise<GenerateXmlResponse | ApiErrorResponse> {
    try {
      // Validar el request
      this.validateRequest(request);
      
      // Convertir el formato de la API externa al formato interno
      const invoiceInput = this.convertToInvoiceInput(request);
      
      // Generar la factura y XML
      const result = generateInvoice(invoiceInput);
      
      return {
        code: ResponseCode.SUCCESS,
        status: "OK",
        message: ResponseMessages.XML_GENERATED_SUCCESS,
        data: result.xml
      };
      
    } catch (error) {
      return this.handleError(error);
    }
  }
  
  /**
   * Valida el request de entrada
   */
  private validateRequest(request: GenerateXmlRequest): void {
    // Validar campos obligatorios del nivel raíz
    if (!request.payload) {
      throw new Error('El campo payload es obligatorio');
    }
    
    // Validar payload
    this.validatePayload(request.payload, request);
  }
  
  /**
   * Valida el payload de la factura
   */
  private validatePayload(payload: GenerateXmlRequest['payload'], request?: GenerateXmlRequest): void {
    // Validar environmentType
    if (!payload.environmentType || !['1', '2'].includes(payload.environmentType)) {
      throw new Error('environmentType debe ser "1" (pruebas) o "2" (producción)');
    }
    
    // Validar sender
    this.validateSender(payload.sender);
    
    // Validar voucher
    this.validateVoucher(payload.voucher);
    
    // Validar customer (puede estar en payload o en el nivel raíz)
    const customer = payload.customer || request?.customer;
    if (!customer) {
      throw new Error('La información del cliente es obligatoria');
    }
    this.validateCustomer(customer);
    
    // Validar details (puede estar en payload o en el nivel raíz)
    const details = payload.details || request?.details;
    if (!details || details.length === 0) {
      throw new Error('Debe incluir al menos un detalle');
    }
    details.forEach((detail, index) => {
      this.validateProductDetail(detail, index);
    });
    
    // Validar paymentForms (puede estar en payload o en el nivel raíz)
    const paymentForms = payload.paymentForms || request?.paymentForms;
    if (!paymentForms || paymentForms.length === 0) {
      throw new Error('Debe incluir al menos una forma de pago');
    }
    paymentForms.forEach((payment, index) => {
      this.validatePaymentForm(payment, index);
    });
  }
  
  /**
   * Valida la información del emisor
   */
  private validateSender(sender: GenerateXmlRequest['payload']['sender']): void {
    if (!sender.identification || sender.identification.length !== 13) {
      throw new Error('La identificación del emisor debe tener exactamente 13 dígitos');
    }
    if (!sender.socialReason) {
      throw new Error('La razón social del emisor es obligatoria');
    }
    if (!sender.mainAddress) {
      throw new Error('La dirección matriz es obligatoria');
    }
    // commercialName es opcional según especificación del usuario
  }
  
  /**
   * Valida la información del comprobante
   */
  private validateVoucher(voucher: GenerateXmlRequest['payload']['voucher']): void {
    if (!voucher.sequentialDocument || voucher.sequentialDocument.length !== 9) {
      throw new Error('El secuencial del documento debe tener exactamente 9 números');
    }
    if (!voucher.typeDocument) {
      throw new Error('El tipo de documento es obligatorio');
    }
    if (!voucher.addressEstablishment) {
      throw new Error('La dirección del establecimiento es obligatoria');
    }
    if (!voucher.pointCode || voucher.pointCode.length !== 3) {
      throw new Error('El punto de emisión debe tener exactamente 3 dígitos');
    }
    if (!voucher.establishmentCode || voucher.establishmentCode.length !== 3) {
      throw new Error('El código del establecimiento debe tener exactamente 3 dígitos');
    }
    if (voucher.totalSinImpuesto < 0) {
      throw new Error('El total sin impuesto no puede ser negativo');
    }
    if (voucher.total < 0) {
      throw new Error('El total no puede ser negativo');
    }
  }
  
  /**
   * Valida la información del cliente
   */
  private validateCustomer(customer: GenerateXmlRequest['payload']['customer']): void {
    if (!customer.identification) {
      throw new Error('La identificación del cliente es obligatoria');
    }
    if (!customer.identificationType) {
      throw new Error('El tipo de identificación del cliente es obligatorio');
    }
    if (!customer.socialReason) {
      throw new Error('La razón social del cliente es obligatoria');
    }
    if (!customer.address) {
      throw new Error('La dirección del cliente es obligatoria');
    }
  }
  
  /**
   * Valida un detalle de producto
   */
  private validateProductDetail(detail: GenerateXmlRequest['payload']['details'][0], index: number): void {
    if (!detail.mainCode) {
      throw new Error(`El código principal del producto ${index + 1} es obligatorio`);
    }
    if (!detail.description) {
      throw new Error(`La descripción del producto ${index + 1} es obligatoria`);
    }
    if (detail.unitValue < 0) {
      throw new Error(`El valor unitario del producto ${index + 1} no puede ser negativo`);
    }
    if (detail.amount <= 0) {
      throw new Error(`La cantidad del producto ${index + 1} debe ser mayor a 0`);
    }
    if (detail.discount < 0) {
      throw new Error(`El descuento del producto ${index + 1} no puede ser negativo`);
    }
    if (!detail.tariffCodeIva) {
      throw new Error(`El código tarifa IVA del producto ${index + 1} es obligatorio`);
    }
    if (detail.valueIva < 0) {
      throw new Error(`El valor IVA del producto ${index + 1} no puede ser negativo`);
    }
    if (detail.subtotal < 0) {
      throw new Error(`El subtotal del producto ${index + 1} no puede ser negativo`);
    }
    if (detail.total < 0) {
      throw new Error(`El total del producto ${index + 1} no puede ser negativo`);
    }
  }
  
  /**
   * Valida una forma de pago
   */
  private validatePaymentForm(payment: GenerateXmlRequest['payload']['paymentForms'][0], index: number): void {
    if (!payment.type) {
      throw new Error(`El tipo de forma de pago ${index + 1} es obligatorio`);
    }
    if (payment.total < 0) {
      throw new Error(`El total de la forma de pago ${index + 1} no puede ser negativo`);
    }
    // timeUnit y plazo son opcionales según especificación del usuario
  }
  
  /**
   * Convierte el formato de la API externa al formato interno
   */
  private convertToInvoiceInput(request: GenerateXmlRequest): InvoiceInput {
    const { payload } = request;
    
    // Adaptar al nuevo formato si customer está en el nivel raíz
    if (request.customer && !payload.customer) {
      payload.customer = request.customer;
    }
    
    // Adaptar al nuevo formato si details está en el nivel raíz
    if (request.details && !payload.details) {
      payload.details = request.details;
    }
    
    // Adaptar al nuevo formato si paymentForms está en el nivel raíz
    if (request.paymentForms && !payload.paymentForms) {
      payload.paymentForms = request.paymentForms;
    }
    
    // Adaptar al nuevo formato si additionalAttributes está en el nivel raíz
    if (request.additionalAttributes && !payload.additionalAttributes) {
      payload.additionalAttributes = request.additionalAttributes;
    }
    
    // Extraer información del RUC del emisor
    const ruc = payload.sender.identification;
    const estab = payload.voucher.establishmentCode;
    const ptoEmi = payload.voucher.pointCode;
    const secuencial = payload.voucher.sequentialDocument;
    
    // Usar fecha de emisión del voucher si está disponible, sino usar fecha actual
    let fechaEmision: string;
    if (payload.voucher.dateEmission) {
      fechaEmision = payload.voucher.dateEmission;
      console.info(`📅 Fecha de emisión del voucher: ${fechaEmision}`);
    } else {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear().toString();
      fechaEmision = `${day}/${month}/${year}`;
      console.info(`📅 Fecha de emisión generada automáticamente: ${fechaEmision}`);
    }
    
    // Usar clave de acceso proporcionada en el JSON
    const claveAcceso = payload.voucher.keyAccess;
    
    if (!claveAcceso) {
      throw new Error('La clave de acceso es requerida en payload.voucher.keyAccess');
    }
    
    console.info(`🔑 Clave de acceso proporcionada: ${claveAcceso}`);
    
    // Crear infoTributaria
    const infoTributaria = {
      ambiente: payload.environmentType,
      tipoEmision: "1", // Emisión normal por defecto
      razonSocial: payload.sender.socialReason,
      nombreComercial: payload.sender.commercialName,
      ruc: ruc,
      claveAcceso: claveAcceso,
      codDoc: payload.voucher.typeDocument,
      estab: estab,
      ptoEmi: ptoEmi,
      secuencial: secuencial,
      dirMatriz: payload.sender.mainAddress,
      regimenMicroempresas: payload.sender.rimpe ? "RIMPE" : undefined,
      contribuyenteRimpe: payload.sender.rimpe,
      ...(payload.sender.specialContributor && { 
        contribuyenteEspecial: payload.sender.specialContributor 
      })
    };
    
    // Crear infoFactura usando los totales del nuevo formato
    const infoFactura = {
      fechaEmision: fechaEmision,
      dirEstablecimiento: payload.voucher.addressEstablishment,
      obligadoContabilidad: payload.sender.requiredAccounting ? "SI" : "NO",
      tipoIdentificacionComprador: payload.customer.identificationType,
      razonSocialComprador: payload.customer.socialReason,
      identificacionComprador: payload.customer.identification,
      direccionComprador: payload.customer.address,
      totalSinImpuestos: (payload.voucher.totalSinImpuesto || 0).toFixed(2),
      totalDescuento: (payload.voucher.totalDiscount || 0).toFixed(2),
      totalConImpuestos: this.buildTotalConImpuestosCorrect(payload),
      importeTotal: (payload.voucher.total || 0).toFixed(2),
      moneda: "DOLAR", // Por defecto
      propina: (payload.voucher.propina || 0).toFixed(2),
      ...(payload.voucher.remissionGuide && { 
        guiaRemision: payload.voucher.remissionGuide 
      }),
      pagos: this.convertPaymentForms(payload.paymentForms)
    };
    
    // Crear detalles
    const detalles = {
      detalle: payload.details.map(detail => ({
        codigoPrincipal: detail.mainCode,
        codigoAuxiliar: detail.auxiliaryCode || "",
        descripcion: detail.description,
        unidadMedida: "UNIDAD", // Por defecto
        cantidad: Math.floor(detail.amount || 0).toString(), // Entero
        precioUnitario: (detail.unitValue || 0).toFixed(2), // Solo 2 decimales
        descuento: (detail.discount || 0).toFixed(2),
        precioTotalSinImpuesto: (detail.subtotal || 0).toFixed(2),
        impuestos: {
          impuesto: [{
            codigo: "2", // IVA
            codigoPorcentaje: detail.tariffCodeIva || "0",
            tarifa: Math.floor(this.calculateVatRate(detail.valueIva || 0, detail.subtotal || 0)).toString(), // Entero
            baseImponible: (detail.subtotal || 0).toFixed(2),
            valor: (detail.valueIva || 0).toFixed(2)
          }]
        }
      }))
    };
    
    // Crear infoAdicional si hay atributos adicionales
    let infoAdicional;
    if (payload.additionalAttributes && payload.additionalAttributes.length > 0) {
      infoAdicional = {
        campoAdicional: payload.additionalAttributes.map(attr => ({
          "@nombre": attr.attribute,
          "#": attr.value
        }))
      };
    }
    
    return {
      infoTributaria,
      infoFactura,
      detalles,
      ...(infoAdicional && { infoAdicional })
    };
  }
  
  /**
   * Construye totalConImpuestos según ficha técnica SRI v231 (SIN tarifa)
   */
  private buildTotalConImpuestosCorrect(payload: GenerateXmlRequest['payload']): any {
    // Agrupar impuestos por código y codigoPorcentaje
    const impuestosAgrupados = new Map<string, {
      codigo: string;
      codigoPorcentaje: string;
      baseImponible: number;
      valor: number;
      tarifa: number;
    }>();

    // Procesar cada detalle para extraer impuestos
    payload.details.forEach(detail => {
      const codigo = "2"; // IVA siempre es código 2
      const codigoPorcentaje = detail.tariffCodeIva || "0";
      const baseImponible = this.safeParseFloat(detail.subtotal);
      const valor = this.safeParseFloat(detail.valueIva);
      const tarifa = this.getTarifaFromCodigoPorcentaje(codigoPorcentaje);

      const key = `${codigo}-${codigoPorcentaje}`;
      
      if (impuestosAgrupados.has(key)) {
        const existing = impuestosAgrupados.get(key)!;
        existing.baseImponible += baseImponible;
        existing.valor += valor;
      } else {
        impuestosAgrupados.set(key, {
          codigo,
          codigoPorcentaje,
          baseImponible,
          valor,
          tarifa
        });
      }
    });

    // Construir la estructura totalConImpuestos (SIN tarifa - solo en detalles)
    const totalImpuestos: any[] = [];
    impuestosAgrupados.forEach(impuesto => {
      totalImpuestos.push({
        codigo: impuesto.codigo,
        codigoPorcentaje: impuesto.codigoPorcentaje,
        baseImponible: impuesto.baseImponible.toFixed(2),
        valor: impuesto.valor.toFixed(2)
        // tarifa eliminada - solo aparece en detalles/impuesto
      });
    });

    return {
      totalImpuesto: totalImpuestos
    };
  }

  /**
   * Obtiene la tarifa correcta basada en el código de porcentaje
   */
  private getTarifaFromCodigoPorcentaje(codigoPorcentaje: string): number {
    const tarifasMap: { [key: string]: number } = {
      '0': 0,     // 0%
      '2': 0,     // 0%
      '3': 12,    // 12%
      '4': 15,    // 15%
      '6': 12,    // 12%
      '7': 15,    // 15%
      '8': 0,     // 0%
      '9': 0,     // 0%
      '10': 12,   // 12%
      '11': 15,   // 15%
      '12': 12,   // 12%
      '13': 15,   // 15%
      '14': 12,   // 12%
      '15': 15,   // 15%
      '16': 12,   // 12%
      '17': 15,   // 15%
      '18': 12,   // 12%
      '19': 15,   // 15%
      '20': 12,   // 12%
      '21': 15,   // 15%
      '22': 12,   // 12%
      '23': 15,   // 15%
      '24': 12,   // 12%
      '25': 15,   // 15%
      '26': 12,   // 12%
      '27': 15,   // 15%
      '28': 12,   // 12%
      '29': 15,   // 15%
      '30': 12,   // 12%
      '31': 15,   // 15%
      '32': 12,   // 12%
      '33': 15,   // 15%
      '34': 12,   // 12%
      '35': 15,   // 15%
      '36': 12,   // 12%
      '37': 15,   // 15%
      '38': 12,   // 12%
      '39': 15,   // 15%
      '40': 12,   // 12%
      '41': 15,   // 15%
      '42': 12,   // 12%
      '43': 15,   // 15%
      '44': 12,   // 12%
      '45': 15,   // 15%
      '46': 12,   // 12%
      '47': 15,   // 15%
      '48': 12,   // 12%
      '49': 15,   // 15%
      '50': 12,   // 12%
      '51': 15,   // 15%
      '52': 12,   // 12%
      '53': 15,   // 15%
      '54': 12,   // 12%
      '55': 15,   // 15%
      '56': 12,   // 12%
      '57': 15,   // 15%
      '58': 12,   // 12%
      '59': 15,   // 15%
      '60': 12,   // 12%
      '61': 15,   // 15%
      '62': 12,   // 12%
      '63': 15,   // 15%
      '64': 12,   // 12%
      '65': 15,   // 15%
      '66': 12,   // 12%
      '67': 15,   // 15%
      '68': 12,   // 12%
      '69': 15,   // 15%
      '70': 12,   // 12%
      '71': 15,   // 15%
      '72': 12,   // 12%
      '73': 15,   // 15%
      '74': 12,   // 12%
      '75': 15,   // 15%
      '76': 12,   // 12%
      '77': 15,   // 15%
      '78': 12,   // 12%
      '79': 15,   // 15%
      '80': 12,   // 12%
      '81': 15,   // 15%
      '82': 12,   // 12%
      '83': 15,   // 15%
      '84': 12,   // 12%
      '85': 15,   // 15%
      '86': 12,   // 12%
      '87': 15,   // 15%
      '88': 12,   // 12%
      '89': 15,   // 15%
      '90': 12,   // 12%
      '91': 15,   // 15%
      '92': 12,   // 12%
      '93': 15,   // 15%
      '94': 12,   // 12%
      '95': 15,   // 15%
      '96': 12,   // 12%
      '97': 15,   // 15%
      '98': 12,   // 12%
      '99': 15    // 15%
    };
    
    return tarifasMap[codigoPorcentaje] || 0;
  }

  /**
   * Convierte un valor a float de forma segura (evita NaN)
   */
  private safeParseFloat(value: any): number {
    if (value === null || value === undefined || value === '') {
      return 0;
    }
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Calcula totalSinImpuestos desde los detalles
   */
  private calculateTotalSinImpuestos(payload: GenerateXmlRequest['payload']): string {
    let total = 0;
    payload.details.forEach(detail => {
      total += this.safeParseFloat(detail.subtotal);
    });
    return total.toFixed(2);
  }

  /**
   * Calcula totalDescuento desde los detalles
   */
  private calculateTotalDescuento(payload: GenerateXmlRequest['payload']): string {
    let total = 0;
    payload.details.forEach(detail => {
      total += this.safeParseFloat(detail.discount);
    });
    return total.toFixed(2);
  }

  /**
   * Calcula importeTotal desde los detalles
   */
  private calculateImporteTotal(payload: GenerateXmlRequest['payload']): string {
    const totalSinImpuestos = parseFloat(this.calculateTotalSinImpuestos(payload));
    const totalDescuento = parseFloat(this.calculateTotalDescuento(payload));
    let totalIVA = 0;
    
    payload.details.forEach(detail => {
      totalIVA += this.safeParseFloat(detail.valueIva);
    });
    
    const propina = this.safeParseFloat(payload.voucher.propina);
    const importeTotal = totalSinImpuestos - totalDescuento + totalIVA + propina;
    
    return importeTotal.toFixed(2);
  }
  
  /**
   * Calcula el total con impuestos (MÉTODO OBSOLETO - usar buildTotalConImpuestosCorrect)
   */
  private calculateTotalWithTaxes(payload: GenerateXmlRequest['payload']): string {
    const totalSinImpuestos = payload.voucher.totalSinImpuesto;
    const totalIva = payload.voucher.valorIva;
    const totalIce = payload.voucher.valorIce || 0;
    const propina = payload.voucher.propina;
    
    return (totalSinImpuestos + totalIva + totalIce + propina).toString();
  }
  
  /**
   * Convierte las formas de pago al formato interno
   */
  private convertPaymentForms(paymentForms: GenerateXmlRequest['payload']['paymentForms']) {
    return {
      pago: paymentForms.map(payment => ({
        formaPago: payment.type,
        total: (payment.total || 0).toFixed(2),
        plazo: payment.plazo,
        unidadTiempo: payment.timeUnit
      }))
    };
  }
  
  /**
   * Calcula la tarifa del IVA
   */
  private calculateVatRate(valueIva: number, baseImponible: number): number {
    if (baseImponible === 0) return 0;
    return (valueIva / baseImponible) * 100;
  }
  
  /**
   * Genera la clave de acceso de 49 dígitos según las reglas del SRI
   */
  private generateAccessKey(params: {
    date: Date;
    codDoc: string;
    ruc: string;
    environment: string;
    establishment: string;
    emissionPoint: string;
    sequential: string;
  }): string {
    try {
      console.info('🔑 Generando clave de acceso de 49 dígitos...');
      
      // 1. Fecha de emisión (8 dígitos) - DDMMAAAA
      const day = params.date.getDate().toString().padStart(2, '0');
      const month = (params.date.getMonth() + 1).toString().padStart(2, '0');
      const year = params.date.getFullYear().toString();
      const fechaEmision = day + month + year;
      
      // 2. Tipo de comprobante (2 dígitos)
      const tipoComprobante = params.codDoc.padStart(2, '0');
      
      // 3. Número de RUC (13 dígitos)
      const ruc = params.ruc.padStart(13, '0');
      
      // 4. Tipo de ambiente (1 dígito)
      const ambiente = params.environment;
      
      // 5. Serie (6 dígitos) - Establecimiento + Punto de emisión
      const serie = params.establishment.padStart(3, '0') + params.emissionPoint.padStart(3, '0');
      
      // 6. Secuencial (9 dígitos)
      const secuencial = params.sequential.padStart(9, '0');
      
      // 7. Código numérico (8 dígitos) - Generar aleatorio
      const codigoNumerico = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
      
      // 8. Tipo de emisión (1 dígito) - Por defecto 1 (normal)
      const tipoEmision = "1";
      
      // Construir clave sin dígito verificador (48 dígitos)
      const claveSinVerificador = fechaEmision + tipoComprobante + ruc + ambiente + serie + secuencial + codigoNumerico + tipoEmision;
      
      // 9. Calcular dígito verificador (módulo 11)
      const digitoVerificador = this.calculateModulo11(claveSinVerificador);
      
      // Clave completa (49 dígitos)
      const claveAcceso = claveSinVerificador + digitoVerificador;
      
      console.info(`✅ Clave de acceso generada: ${claveAcceso} (${claveAcceso.length} dígitos)`);
      
      return claveAcceso;
      
    } catch (error) {
      console.error('❌ Error generando clave de acceso:', error);
      throw new Error('Error al generar la clave de acceso');
    }
  }

  /**
   * Calcula el dígito verificador usando módulo 11
   */
  private calculateModulo11(clave: string): string {
    const factores = [7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    
    let suma = 0;
    for (let i = 0; i < clave.length; i++) {
      suma += parseInt(clave[i]) * factores[i];
    }
    
    const residuo = suma % 11;
    const digitoVerificador = residuo < 2 ? residuo : 11 - residuo;
    
    return digitoVerificador.toString();
  }

  /**
   * Maneja los errores y los convierte a formato de respuesta
   */
  private handleError(error: any): ApiErrorResponse {
    console.error('Error en GenerateXmlService:', error);
    
    if (error instanceof Error) {
      return {
        code: ResponseCode.VALIDATION_ERROR,
        status: "ERROR",
        message: error.message
      };
    }
    
    return {
      code: ResponseCode.INTERNAL_SERVER_ERROR,
      status: "ERROR",
      message: ResponseMessages.INTERNAL_ERROR
    };
  }
}
