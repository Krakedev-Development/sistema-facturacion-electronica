import { InvoiceCreateRequest } from '../types/invoice.types';

/**
 * Servicio para generar XML de facturas según formato del SRI
 */
export class XMLGeneratorService {
  
  /**
   * Genera el XML de la factura con el formato exacto del SRI
   */
  generate(data: InvoiceCreateRequest): string {
    const { payload } = data;
    
    // XML SIN la declaración (se agrega después de firmar)
    const xml = `<factura id="comprobante" version="1.1.0">
<infoTributaria>
<ambiente>${payload.environmentType}</ambiente>
<tipoEmision>1</tipoEmision>
<razonSocial>${this.escapeXml(payload.sender.socialReason)}</razonSocial>
<nombreComercial>${this.escapeXml(payload.sender.socialReason)}</nombreComercial>
<ruc>${payload.sender.identification}</ruc>
<claveAcceso>${payload.voucher.keyAccess}</claveAcceso>
<codDoc>${payload.voucher.typeDocument}</codDoc>
<estab>${payload.voucher.establishmentCode}</estab>
<ptoEmi>${payload.voucher.pointCode}</ptoEmi>
<secuencial>${payload.voucher.sequentialDocument}</secuencial>
<dirMatriz>${this.escapeXml(payload.sender.mainAddress)}</dirMatriz>
</infoTributaria>

<infoFactura>
<fechaEmision>${this.getCurrentDate()}</fechaEmision>
<dirEstablecimiento>${this.escapeXml(payload.voucher.addressEstablishment)}</dirEstablecimiento>
<obligadoContabilidad>${payload.sender.requiredAccounting ? 'SI' : 'NO'}</obligadoContabilidad>
<tipoIdentificacionComprador>${payload.customer.identificationType}</tipoIdentificacionComprador>
<razonSocialComprador>${this.escapeXml(payload.customer.socialReason)}</razonSocialComprador>
<identificacionComprador>${payload.customer.identification}</identificacionComprador>
<direccionComprador>${this.escapeXml(payload.customer.address)}</direccionComprador>
<totalSinImpuestos>${this.formatDecimal(payload.voucher.totalSinImpuesto)}</totalSinImpuestos>
<totalDescuento>${this.formatDecimal(payload.voucher.totalDiscount)}</totalDescuento>
<totalConImpuestos>
${this.generateTotalImpuestos(payload.details)}
</totalConImpuestos>
<propina>${this.formatDecimal(payload.voucher.propina)}</propina>
<importeTotal>${this.formatDecimal(payload.voucher.total)}</importeTotal>
<moneda>DOLAR</moneda>
<pagos>
${this.generatePagos(payload.paymentForms)}
</pagos>
</infoFactura>

<detalles>
${this.generateDetalles(payload.details)}
</detalles>
${this.generateInfoAdicional(payload.additionalAttributes)}
</factura>`;

    return xml;
  }
  
  /**
   * Genera la sección de detalles
   */
  private generateDetalles(details: any[]): string {
    return details.map(detail => {
      // Generar impuestos dinámicamente
      const impuestos = [];
      
      // ICE
      if (detail.ice) {
        impuestos.push(`<impuesto>
<codigo>${detail.ice.codeIva}</codigo>
<codigoPorcentaje>${detail.ice.tariffCodeIva}</codigoPorcentaje>
<tarifa>${this.getIvaTarifa(detail.ice.tariffCodeIva)}</tarifa>
<baseImponible>${this.formatDecimal(detail.ice.baseImponible)}</baseImponible>
<valor>${this.formatDecimal(detail.ice.valueIva)}</valor>
</impuesto>`);
      }
      
      // IVA
      if (detail.iva) {
        impuestos.push(`<impuesto>
<codigo>${detail.iva.codeIva}</codigo>
<codigoPorcentaje>${detail.iva.tariffCodeIva}</codigoPorcentaje>
<tarifa>${this.getIvaTarifa(detail.iva.tariffCodeIva)}</tarifa>
<baseImponible>${this.formatDecimal(detail.iva.baseImponible)}</baseImponible>
<valor>${this.formatDecimal(detail.iva.valueIva)}</valor>
</impuesto>`);
      }
      
      // IRBPNR
      if (detail.irbpnr) {
        impuestos.push(`<impuesto>
<codigo>${detail.irbpnr.codeIva}</codigo>
<codigoPorcentaje>${detail.irbpnr.tariffCodeIva}</codigoPorcentaje>
<tarifa>${this.getIvaTarifa(detail.irbpnr.tariffCodeIva)}</tarifa>
<baseImponible>${this.formatDecimal(detail.irbpnr.baseImponible)}</baseImponible>
<valor>${this.formatDecimal(detail.irbpnr.valueIva)}</valor>
</impuesto>`);
      }
      
      // Compatibilidad con estructura antigua (fallback)
      if (impuestos.length === 0 && detail.tariffCodeIva) {
        impuestos.push(`<impuesto>
<codigo>${detail.codeIva || '2'}</codigo>
<codigoPorcentaje>${detail.tariffCodeIva}</codigoPorcentaje>
<tarifa>${this.getIvaTarifa(detail.tariffCodeIva)}</tarifa>
<baseImponible>${this.formatDecimal(detail.subtotal)}</baseImponible>
<valor>${this.formatDecimal(detail.valueIva)}</valor>
</impuesto>`);
      }
      
      return `<detalle>
<codigoPrincipal>${this.escapeXml(detail.mainCode)}</codigoPrincipal>
${detail.auxiliaryCode ? `<codigoAuxiliar>${this.escapeXml(detail.auxiliaryCode)}</codigoAuxiliar>` : ''}
<descripcion>${this.escapeXml(detail.description)}</descripcion>
<unidadMedida>UNIDAD</unidadMedida>
<cantidad>${this.formatSixDecimals(detail.amount)}</cantidad>
<precioUnitario>${this.formatSixDecimals(detail.unitValue)}</precioUnitario>
<descuento>${this.formatDecimal(detail.discount)}</descuento>
<precioTotalSinImpuesto>${this.formatDecimal(detail.subtotal)}</precioTotalSinImpuesto>
<impuestos>
${impuestos.join('\n')}
</impuestos>
</detalle>`;
    }).join('\n');
  }
  
  /**
   * Genera la sección de totalConImpuestos
   */
  private generateTotalImpuestos(details: any[]): string {
    // Agrupar todos los impuestos por tipo
    const impuestosMap = new Map<string, { base: number, valor: number, codigo: string, codigoPorcentaje: string }>();
    
    details.forEach(detail => {
      // ICE
      if (detail.ice) {
        const key = `ice_${detail.ice.tariffCodeIva}`;
        if (!impuestosMap.has(key)) {
          impuestosMap.set(key, { 
            base: 0, 
            valor: 0, 
            codigo: detail.ice.codeIva,
            codigoPorcentaje: detail.ice.tariffCodeIva
          });
        }
        const current = impuestosMap.get(key)!;
        current.base += detail.ice.baseImponible;
        current.valor += detail.ice.valueIva;
      }
      
      // IVA
      if (detail.iva) {
        const key = `iva_${detail.iva.tariffCodeIva}`;
        if (!impuestosMap.has(key)) {
          impuestosMap.set(key, { 
            base: 0, 
            valor: 0, 
            codigo: detail.iva.codeIva,
            codigoPorcentaje: detail.iva.tariffCodeIva
          });
        }
        const current = impuestosMap.get(key)!;
        current.base += detail.iva.baseImponible;
        current.valor += detail.iva.valueIva;
      }
      
      // IRBPNR
      if (detail.irbpnr) {
        const key = `irbpnr_${detail.irbpnr.tariffCodeIva}`;
        if (!impuestosMap.has(key)) {
          impuestosMap.set(key, { 
            base: 0, 
            valor: 0, 
            codigo: detail.irbpnr.codeIva,
            codigoPorcentaje: detail.irbpnr.tariffCodeIva
          });
        }
        const current = impuestosMap.get(key)!;
        current.base += detail.irbpnr.baseImponible;
        current.valor += detail.irbpnr.valueIva;
      }
      
      // Compatibilidad con estructura antigua (fallback)
      if (!detail.ice && !detail.iva && !detail.irbpnr && detail.tariffCodeIva) {
        const key = `legacy_${detail.tariffCodeIva}`;
        if (!impuestosMap.has(key)) {
          impuestosMap.set(key, { 
            base: 0, 
            valor: 0, 
            codigo: detail.codeIva || '2',
            codigoPorcentaje: detail.tariffCodeIva
          });
        }
        const current = impuestosMap.get(key)!;
        current.base += detail.subtotal;
        current.valor += detail.valueIva;
      }
    });
    
    const impuestos = Array.from(impuestosMap.values()).map(data => `<totalImpuesto>
<codigo>${data.codigo}</codigo>
<codigoPorcentaje>${data.codigoPorcentaje}</codigoPorcentaje>
<baseImponible>${this.formatDecimal(data.base)}</baseImponible>
<valor>${this.formatDecimal(data.valor)}</valor>
</totalImpuesto>`);
    
    return impuestos.join('\n');
  }
  
  /**
   * Genera la sección de pagos
   */
  private generatePagos(paymentForms: any[]): string {
    return paymentForms.map(payment => `<pago>
<formaPago>${payment.type}</formaPago>
<total>${this.formatDecimal(payment.total)}</total>
<plazo>${payment.plazo}</plazo>
<unidadTiempo>${payment.timeUnit}</unidadTiempo>
</pago>`).join('\n');
  }
  
  /**
   * Genera la sección de información adicional
   */
  private generateInfoAdicional(attributes?: any[]): string {
    if (!attributes || attributes.length === 0) {
      return '';
    }
    
    const campos = attributes.map(attr => 
      `<campoAdicional nombre="${this.escapeXml(attr.attribute)}">${this.escapeXml(attr.value)}</campoAdicional>`
    ).join('\n');
    
    return `<infoAdicional>
${campos}
</infoAdicional>`;
  }
  
  /**
   * Obtiene la tarifa de IVA según el código
   */
  private getIvaTarifa(codigo: string): string {
    const tarifas: { [key: string]: string } = {
      '0': '0.00',    // IVA 0%
      '2': '12.00',   // IVA 12%
      '3': '14.00',   // IVA 14%
      '4': '15.00',   // IVA 15%
      '6': '0.00',    // No objeto de IVA
      '7': '0.00'     // Exento de IVA
    };
    return tarifas[codigo] || '0.00';
  }
  
  /**
   * Formatea números decimales a 2 decimales
   */
  private formatDecimal(value: number): string {
    return value.toFixed(2);
  }
  
  /**
   * Formatea números decimales a 6 decimales (para cantidad y precio unitario)
   */
  private formatSixDecimals(value: number): string {
    return value.toFixed(6);
  }
  
  /**
   * Escapa caracteres especiales XML
   */
  private escapeXml(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  
  /**
   * Obtiene la fecha actual en formato dd/MM/yyyy
   */
  private getCurrentDate(): string {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
  }
}

