/**
 * Utilidad para parsear XML de facturas electrónicas ecuatorianas
 */

import xml2js from 'xml2js';
import { InvoiceXmlData } from '../types/pdf.types';

export class XmlParser {
  /**
   * Parsea un string XML a objeto JavaScript
   * @param xmlString - String XML de la factura
   * @returns Objeto JavaScript con los datos de la factura
   */
  static async parseInvoiceXml(xmlString: string): Promise<InvoiceXmlData> {
    try {
      // Limpiar el XML de caracteres no deseados
      const cleanXml = this.cleanXml(xmlString);

      // Configurar el parser
      const parser = new xml2js.Parser({
        explicitArray: false,
        mergeAttrs: false,
        ignoreAttrs: false
      });

      // Parsear el XML
      const result = await parser.parseStringPromise(cleanXml);
      
      return result as InvoiceXmlData;
    } catch (error) {
      throw new Error(`Error al parsear XML: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  /**
   * Limpia el XML de caracteres no deseados
   * @param xmlString - String XML crudo
   * @returns String XML limpio
   */
  static cleanXml(xmlString: string): string {
    // Eliminar BOM (Byte Order Mark)
    let cleaned = xmlString.replace(/^\uFEFF/, '');
    
    // Eliminar espacios en blanco al inicio y final
    cleaned = cleaned.trim();
    
    // Decodificar entidades HTML si existen
    cleaned = this.decodeHtmlEntities(cleaned);
    
    // Buscar el inicio del XML válido
    const xmlStartIndex = cleaned.search(/<\?xml|<factura/i);
    if (xmlStartIndex > 0) {
      cleaned = cleaned.substring(xmlStartIndex);
    }
    
    return cleaned;
  }

  /**
   * Decodifica entidades HTML en el XML
   * @param text - Texto con entidades HTML
   * @returns Texto decodificado
   */
  private static decodeHtmlEntities(text: string): string {
    const entities: { [key: string]: string } = {
      '&lt;': '<',
      '&gt;': '>',
      '&amp;': '&',
      '&quot;': '"',
      '&#39;': "'",
      '&apos;': "'"
    };

    return text.replace(/&[a-z0-9#]+;/gi, (match) => {
      return entities[match] || match;
    });
  }

  /**
   * Valida que el XML contenga los elementos básicos requeridos
   * @param xmlData - Datos parseados del XML
   * @returns true si es válido, false si no
   */
  static validateInvoiceXml(xmlData: InvoiceXmlData): boolean {
    try {
      const { factura } = xmlData;
      
      // Validar que existan las secciones principales
      if (!factura) return false;
      if (!factura.infoTributaria) return false;
      if (!factura.infoFactura) return false;
      if (!factura.detalles) return false;
      
      // Validar campos críticos de infoTributaria
      const { infoTributaria } = factura;
      if (!infoTributaria.claveAcceso) return false;
      if (!infoTributaria.ruc) return false;
      if (!infoTributaria.razonSocial) return false;
      
      // Validar campos críticos de infoFactura
      const { infoFactura } = factura;
      if (!infoFactura.fechaEmision) return false;
      if (!infoFactura.razonSocialComprador) return false;
      if (!infoFactura.importeTotal) return false;
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Extrae información resumida del XML para logs
   * @param xmlData - Datos parseados del XML
   * @returns Objeto con información resumida
   */
  static extractSummary(xmlData: InvoiceXmlData): {
    claveAcceso: string;
    ruc: string;
    razonSocial: string;
    fechaEmision: string;
    importeTotal: string;
    numeroFactura: string;
  } {
    const { factura } = xmlData;
    const { infoTributaria, infoFactura } = factura;
    
    return {
      claveAcceso: infoTributaria.claveAcceso,
      ruc: infoTributaria.ruc,
      razonSocial: infoTributaria.razonSocial,
      fechaEmision: infoFactura.fechaEmision,
      importeTotal: infoFactura.importeTotal,
      numeroFactura: `${infoTributaria.estab}-${infoTributaria.ptoEmi}-${infoTributaria.secuencial}`
    };
  }
}

