/**
 * Servicio de Generación de PDF para Facturas Electrónicas Ecuatorianas
 * 
 * Usa Puppeteer + Handlebars para generar PDFs profesionales
 * evitando problemas de superposición de texto mediante layout HTML/CSS
 */

import Handlebars from 'handlebars';
import puppeteer from 'puppeteer';
import bwipjs from 'bwip-js';
import * as fs from 'fs';
import * as path from 'path';
import { 
  InvoiceXmlData, 
  CampoAdicional,
  InvoiceRecord 
} from '../types/pdf.types';
import { invoiceHtmlTemplate } from '../templates/invoiceTemplate';
import { getPuppeteerConfig, configurePageTimeouts, PUPPETEER_CONFIG } from '../config/puppeteer.config';

// Helper para formatear números a 2 decimales
function cents(n: number | string): number {
  const v = typeof n === "string" ? Number(n) : n;
  return isFinite(v) ? v : 0;
}

export class PdfGeneratorService {
  private fontFamily: string = 'Arial, Helvetica, sans-serif';
  private template: HandlebarsTemplateDelegate;

  constructor() {
    // Registrar helper de Handlebars para formateo de dinero
    Handlebars.registerHelper('money', (v) => cents(v).toFixed(2));
    
    // Compilar plantilla
    this.template = Handlebars.compile(invoiceHtmlTemplate);
  }

  /**
   * Genera un PDF de factura electrónica ecuatoriana usando Puppeteer + Handlebars
   * @param xmlData - Datos parseados del XML de la factura
   * @param invoiceRecord - Registro de la factura de la base de datos (opcional)
   * @returns Buffer del PDF generado
   */
  
  async generateInvoicePdf(
    xmlData: InvoiceXmlData, 
    invoiceRecord?: InvoiceRecord
  ): Promise<Buffer> {
    try {
      // Extraer datos del XML
      const { factura } = xmlData;
      const infoTrib = factura.infoTributaria || {};
      const infoFac = factura.infoFactura || {};
      
      // Detalles (puede venir como objeto o array)
      const detallesRaw = factura.detalles?.detalle;
      const detalles = Array.isArray(detallesRaw)
        ? detallesRaw
        : detallesRaw
        ? [detallesRaw]
        : [];

      // Pagos (puede venir como objeto o array)
      const pagosRaw = (infoFac as any).pagos?.pago;
      const pagos = Array.isArray(pagosRaw)
        ? pagosRaw
        : pagosRaw
        ? [pagosRaw]
        : [];

      // Información adicional (puede venir como objeto o array)
      const infoAdicionalRaw = factura.infoAdicional?.campoAdicional;
      const infoAdicionalArray = Array.isArray(infoAdicionalRaw)
        ? infoAdicionalRaw
        : infoAdicionalRaw
        ? [infoAdicionalRaw]
        : [];

      // Generar código de barras de la clave de acceso (Code128)
      const claveAcceso = infoTrib.claveAcceso || "";
      let barcodeDataUrl = "";
      
      if (claveAcceso) {
        try {
          const barcodeBuffer = await bwipjs.toBuffer({
            bcid: 'code128',        // Tipo de código de barras
            text: claveAcceso,      // Texto a codificar
            scale: 2,               // Factor de escala
            height: 10,             // Altura en mm
            includetext: false,     // No incluir texto debajo
            textxalign: 'center',   // Alineación del texto
          });
          
          // Convertir buffer a data URL
          barcodeDataUrl = `data:image/png;base64,${barcodeBuffer.toString('base64')}`;
        } catch (error) {
          console.error('❌ Error generando código de barras:', error);
          barcodeDataUrl = "";
        }
      }

      // Procesar logo del establishment
      const logoDataUrl = await this.processLogo(invoiceRecord?.emission_point?.establishment?.logo_url);

      // Preparar datos para la plantilla
      const data = {
        emisor: {
          razonSocial: infoTrib.razonSocial || "",
          nombreComercial: infoTrib.nombreComercial || infoTrib.razonSocial || "",
          ruc: infoTrib.ruc || "",
          dirMatriz: infoTrib.dirMatriz || infoFac.dirEstablecimiento || "",
          telefono: invoiceRecord?.company?.phone_number || "N/A",
          email: invoiceRecord?.company?.email || "N/A",
          obligadoContab: infoFac.obligadoContabilidad === 'SI' ? 'SÍ' : 'NO',
          ambiente: infoTrib.ambiente === "1" ? "PRUEBAS" : "PRODUCCIÓN",
          establecimiento: `${infoTrib.estab || ""}-${infoTrib.ptoEmi || ""}-${infoTrib.secuencial || ""}`,
          numero: `${infoTrib.estab || "000"}-${infoTrib.ptoEmi || "000"}-${(infoTrib.secuencial || "").toString().padStart(9, "0")}`,
          logoDataUrl, // Logo procesado del establishment
        },
        autorizacion: {
          claveAcceso,
          numeroAutorizacion: invoiceRecord?.authorization_number || "PENDIENTE",
          fechaAutorizacion: invoiceRecord?.authorization_date || "PENDIENTE",
          codDoc: infoTrib.codDoc || "01",
          fechaEmision: infoFac.fechaEmision || "",
          tipoEmision: infoTrib.tipoEmision === "1" ? "NORMAL" : "CONTINGENCIA",
          barcodeDataUrl,  // Código de barras en lugar de QR
        },
        comprador: {
          razonSocial: infoFac.razonSocialComprador || "",
          identificacion: infoFac.identificacionComprador || "",
          direccion: infoFac.direccionComprador || infoFac.dirEstablecimiento || "",
          telefono: this.getAdditionalField(infoAdicionalArray, 'Telefono') || "N/A",
          email: this.getAdditionalField(infoAdicionalArray, 'Email') || "N/A",
        },
        detalles: detalles.map((d: any) => ({
          codigo: d.codigoPrincipal || d.codigoAuxiliar || "",
          descripcion: d.descripcion || "",
          cantidad: Number(d.cantidad || 0),
          precioUnitario: Number(d.precioUnitario || 0),
          descuento: Number(d.descuento || 0),
          precioTotalSinImpuesto: Number(d.precioTotalSinImpuesto || 0),
        })),
        infoAdicional: infoAdicionalArray.map((campo: CampoAdicional) => ({
          nombre: campo.$?.nombre || '',
          valor: campo._ || ''
        })),
        pagos: pagos.map((p: any) => ({
          formaPago: this.getFormaPagoNombre(p.formaPago),
          total: Number(p.total || 0),
          plazo: p.plazo || "0",
          unidadTiempo: p.unidadTiempo || "dias",
        })),
        totales: this.calculateTotals(infoFac, infoFac.totalConImpuestos ?? factura.totalConImpuestos),
        fontFamily: this.fontFamily,
      };

      // Compilar HTML con los datos
      const html = this.template(data);

      // Verificar si estamos en Render
      const isRender = process.env.NODE_ENV === 'production' && process.env.RENDER;
      
      if (isRender) {
        console.log('🚀 Render detectado: usando configuración optimizada para PDF');
        return await this.generatePdfOptimizedForRender(html);
      } else {
        console.log('💻 Desarrollo: usando configuración normal para PDF');
        return await this.generatePdfNormal(html);
      }

    } catch (error) {
      console.error('❌ Error en PdfGeneratorService:', error);
      throw error;
    }
  }

  /**
   * Genera PDF con configuración optimizada para Render
   */
  private async generatePdfOptimizedForRender(html: string): Promise<Buffer> {
    let browser: any = null;
    try {
      console.log('🚀 Lanzando Puppeteer con configuración optimizada para Render...');
      
      // Configuración ultra-optimizada para Render
      const launchConfig = {
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-extensions',
          '--disable-plugins',
          '--disable-default-apps',
          '--disable-sync',
          '--disable-translate',
          '--hide-scrollbars',
          '--mute-audio',
          '--no-default-browser-check',
          '--no-pings',
          '--disable-logging',
          '--disable-permissions-api',
          '--disable-notifications',
          '--disable-popup-blocking',
          '--disable-prompt-on-repost',
          '--disable-hang-monitor',
          '--disable-client-side-phishing-detection',
          '--disable-component-extensions-with-background-pages',
          '--disable-background-networking',
          '--disable-sync-preferences',
          '--metrics-recording-only',
          '--no-report-upload',
          '--safebrowsing-disable-auto-update',
          '--enable-automation',
          '--password-store=basic',
          '--use-mock-keychain',
          '--memory-pressure-off',
          '--max_old_space_size=2048'
        ],
        headless: true,
        timeout: 120000, // 2 minutos
        protocolTimeout: 120000, // 2 minutos
        devtools: false,
        ignoreDefaultArgs: ['--disable-extensions'],
        ignoreHTTPSErrors: true,
        defaultViewport: {
          width: 1280,
          height: 720,
          deviceScaleFactor: 1
        }
      };
      
      browser = await puppeteer.launch(launchConfig);
      const page = await browser.newPage();
      
      // Configurar timeouts agresivos para Render
      await page.setDefaultTimeout(120000); // 2 minutos
      await page.setDefaultNavigationTimeout(120000); // 2 minutos
      
      console.log('📄 Cargando contenido HTML...');
      await page.setContent(html, { 
        waitUntil: 'domcontentloaded',
        timeout: 120000
      });

      console.log('📄 Generando PDF...');
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '16mm',
          right: '14mm',
          bottom: '16mm',
          left: '14mm'
        },
        timeout: 120000, // 2 minutos
        preferCSSPageSize: false,
        displayHeaderFooter: false,
        scale: 1
      });

      await browser.close();
      console.log('✅ PDF generado exitosamente en Render');
      return Buffer.from(pdfBuffer);
      
    } catch (error: any) {
      if (browser) {
        await browser.close().catch(() => {});
      }
      console.error('❌ Error generando PDF en Render:', error.message);
      throw error;
    }
  }

  /**
   * Genera PDF con configuración normal para desarrollo
   */
  private async generatePdfNormal(html: string): Promise<Buffer> {
    let browser: any = null;
    try {
      console.log('🚀 Lanzando Puppeteer con configuración normal...');
      
      // Configuración normal para desarrollo
      const launchConfig = getPuppeteerConfig();
      browser = await puppeteer.launch(launchConfig);
      const page = await browser.newPage();
      
      // Configurar timeouts y opciones de página
      await configurePageTimeouts(page);
      
      console.log('📄 Cargando contenido HTML...');
      await page.setContent(html, { 
        waitUntil: PUPPETEER_CONFIG.page.waitUntil,
        timeout: PUPPETEER_CONFIG.page.timeout
      });

      console.log('📄 Generando PDF...');
      const pdfBuffer = await page.pdf({
        ...PUPPETEER_CONFIG.pdf,
        timeout: PUPPETEER_CONFIG.pdf.timeout
      });

      await browser.close();
      console.log('✅ PDF generado exitosamente en desarrollo');
      return Buffer.from(pdfBuffer);
      
    } catch (error: any) {
      if (browser) {
        await browser.close().catch(() => {});
      }
      console.error('❌ Error generando PDF en desarrollo:', error.message);
      throw error;
    }
  }

  /**
   * Obtiene un campo adicional por nombre
   */
  private getAdditionalField(infoAdicional: CampoAdicional[], fieldName: string): string {
    if (!infoAdicional || infoAdicional.length === 0) return '';
    
    const campo = infoAdicional.find((c: CampoAdicional) => c.$?.nombre === fieldName);
    return campo?._ || '';
  }

  /**
   * Extrae valor de texto de un nodo XML (xml2js puede devolver string, array o { _: "valor" })
   */
  private getXmlText(value: any): string {
    if (value == null) return '';
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) return (value[0] != null ? String(value[0]) : '').trim();
    if (typeof value === 'object' && '_' in value) return String((value as { _: unknown })._).trim();
    return String(value).trim();
  }

  /**
   * Calcula todos los totales de la factura desde infoFactura y totalConImpuestos del XML.
   * totalConImpuestos está dentro de infoFactura en el XML del SRI.
   */
  private calculateTotals(infoFactura: any, totalConImpuestos?: any) {
    // totalConImpuestos puede estar en factura o en infoFactura; totalImpuesto puede ser 1 o varios
    const totalImpuestosRaw = totalConImpuestos?.totalImpuesto;
    const totalImpuestosArray = Array.isArray(totalImpuestosRaw)
      ? totalImpuestosRaw
      : totalImpuestosRaw != null
      ? [totalImpuestosRaw]
      : [];

    // Acumuladores según ficha técnica SRI:
    // - codigo 2  => IVA (codigoPorcentaje: 0,2,3,4,6,7)
    // - codigo 3  => ICE
    // - codigo 5  => IRBPNR
    let subtotal15 = 0;
    let subtotal0 = 0;
    let subtotalNoObjeto = 0;
    let subtotalExento = 0;
    let iva15 = 0;
    let ice = 0;
    let irbpnr = 0;

    for (const imp of totalImpuestosArray) {
      const codigo = this.getXmlText(imp?.codigo);
      const codigoPorcentaje = this.getXmlText(imp?.codigoPorcentaje);
      const base = Number(this.getXmlText(imp?.baseImponible) || 0);
      const valor = Number(this.getXmlText(imp?.valor) || 0);

      // IVA (código 2). 15% = codigoPorcentaje 4; 12% = 2; 0% = 0; etc.
      if (codigo === '2') {
        if (codigoPorcentaje === '4') {
          subtotal15 += base;
          iva15 += valor;
        } else if (codigoPorcentaje === '0') {
          subtotal0 += base;
        } else if (codigoPorcentaje === '6') {
          subtotalNoObjeto += base;
        } else if (codigoPorcentaje === '7') {
          subtotalExento += base;
        } else if (codigoPorcentaje === '2' || codigoPorcentaje === '3') {
          // IVA 12% o 14%: usar base/valor para no dejar en cero si solo hay esta tarifa
          subtotal15 += base;
          iva15 += valor;
        }
      }

      if (codigo === '3') ice += valor;
      if (codigo === '5') irbpnr += valor;
    }

    return {
      subtotal15,
      subtotal0,
      subtotalNoObjeto,
      subtotalExento,
      subtotalSinImpuestos: Number(this.getXmlText(infoFactura?.totalSinImpuestos) || 0),
      descuentos: Number(this.getXmlText(infoFactura?.totalDescuento) || 0),
      ice,
      iva15,
      irbpnr,
      propina: Number(this.getXmlText(infoFactura?.propina) || 0),
      importeTotal: Number(this.getXmlText(infoFactura?.importeTotal) || 0),
      moneda: this.getXmlText(infoFactura?.moneda) || "USD",
    };
  }

  /**
   * Convierte código de forma de pago a nombre legible
   */
  private getFormaPagoNombre(codigo: string): string {
    const formasPago: { [key: string]: string } = {
      '01': 'SIN UTILIZACION DEL SISTEMA FINANCIERO',
      '15': 'COMPENSACIÓN DE DEUDAS',
      '16': 'TARJETA DE DÉBITO',
      '17': 'DINERO ELECTRÓNICO',
      '18': 'TARJETA PREPAGO',
      '19': 'TARJETA DE CRÉDITO',
      '20': 'OTROS CON UTILIZACIÓN DEL SISTEMA FINANCIERO',
      '21': 'ENDOSO DE TÍTULOS',
    };

    return formasPago[codigo] || `FORMA DE PAGO ${codigo}`;
  }

  /**
   * Procesa el logo del establishment y lo convierte a data URL
   */
  private async processLogo(logoUrl: string | null | undefined): Promise<string> {
    if (!logoUrl) {
      return "";
    }

    try {
      // Si ya es un data URL, retornarlo directamente
      if (logoUrl.startsWith('data:')) {
        return logoUrl;
      }

      // Si es una URL HTTP/HTTPS, descargar y convertir a base64
      if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://')) {
        console.log(`🌐 Descargando logo desde URL: ${logoUrl}`);
        
        // Usar fetch para descargar la imagen
        const response = await fetch(logoUrl);
        if (!response.ok) {
          console.warn(`⚠️ No se pudo descargar logo desde ${logoUrl}: ${response.status}`);
          return "";
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const base64 = buffer.toString('base64');
        
        // Detectar tipo MIME
        const contentType = response.headers.get('content-type') || 'image/png';
        
        return `data:${contentType};base64,${base64}`;
      }

      // Si es un path local, leer el archivo
      if (fs.existsSync(logoUrl)) {
        console.log(`📁 Leyendo logo desde archivo local: ${logoUrl}`);
        
        const buffer = fs.readFileSync(logoUrl);
        const base64 = buffer.toString('base64');
        
        // Detectar extensión para determinar tipo MIME
        const ext = path.extname(logoUrl).toLowerCase();
        const mimeTypes: { [key: string]: string } = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.gif': 'image/gif',
          '.webp': 'image/webp'
        };
        
        const contentType = mimeTypes[ext] || 'image/png';
        
        return `data:${contentType};base64,${base64}`;
      }

      // Si es un path relativo, intentar resolverlo desde el directorio del proyecto
      const fullPath = path.resolve(process.cwd(), logoUrl);
      if (fs.existsSync(fullPath)) {
        console.log(`📁 Leyendo logo desde path relativo: ${fullPath}`);
        
        const buffer = fs.readFileSync(fullPath);
        const base64 = buffer.toString('base64');
        
        const ext = path.extname(fullPath).toLowerCase();
        const mimeTypes: { [key: string]: string } = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.gif': 'image/gif',
          '.webp': 'image/webp'
        };
        
        const contentType = mimeTypes[ext] || 'image/png';
        
        return `data:${contentType};base64,${base64}`;
      }

      console.warn(`⚠️ Logo no encontrado: ${logoUrl}`);
      return "";

    } catch (error) {
      console.error(`❌ Error procesando logo ${logoUrl}:`, error);
      return "";
    }
  }
}
