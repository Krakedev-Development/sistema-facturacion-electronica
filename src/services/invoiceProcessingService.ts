import { PrismaClient } from '@prisma/client';
import { XMLGeneratorService } from './xmlGeneratorService';
import { InvoiceCreateRequest, InvoiceProcessingResult } from '../types/invoice.types';
// CertificateHelper removed - using direct certificate access
import { sendInvoiceEmail } from './emailService';
import { PdfGeneratorService } from './pdfGeneratorService';
import { XmlParser } from '../utils/xmlParser';
import { SriRetryHelper } from '../utils/sriRetryHelper';
import { PasswordEncryption } from '../utils/passwordEncryption';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

// Importar funciones de sri-firma-xml
const sriFunctions = require('../sri-firma-xml/index.js');

/**
 * Pipeline completo de procesamiento de facturas
 * Coordina: Crear → Generar XML → Firmar → Enviar → Autorizar → Guardar
 */
export class InvoiceProcessingService {
  private prisma = new PrismaClient();
  private xmlGenerator = new XMLGeneratorService();
  private pdfGenerator = new PdfGeneratorService();
  private tempDir = path.join(process.cwd(), 'temp');

  constructor() {
    // Crear directorio temporal si no existe
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  /**
   * Procesa una factura de inicio a fin (TODO automático)
   * @param data - Datos de la factura
   * @param companyId - ID de la empresa
   * @returns Resultado completo del procesamiento
   */
  async processInvoice(data: InvoiceCreateRequest, companyId: string): Promise<InvoiceProcessingResult> {
    let invoiceId: string | null = null;

    try {
      console.log('🚀 ========================================');
      console.log('🚀 INICIANDO PROCESO DE FACTURACIÓN');
      console.log('🚀 ========================================\n');

      // ===================================
      // PASO 1: Obtener punto de emisión e incrementar secuencial
      // ===================================
      console.log('📋 PASO 1: Verificando punto de emisión...');
      const emissionPoint = await this.getAndValidateEmissionPoint(data.establishment_id);
      console.log(`   ✅ Punto encontrado: ${emissionPoint.name}`);
      console.log(`   📝 Secuencial actual: ${emissionPoint.current_serial}\n`);

      // ===================================
      // PASO 2: Crear factura en base de datos
      // ===================================
      console.log('💾 PASO 2: Creando factura en base de datos...');
      let invoice = await this.createInvoiceInDB(data, companyId, emissionPoint);
      invoiceId = invoice.id_invoice;
      
      // Recargar con company incluido para usar en pasos siguientes
      invoice = await this.prisma.invoice.findUnique({
        where: { id_invoice: invoice.id_invoice },
        include: { company: true }
      }) as any;
      
      console.log(`   ✅ Factura creada con ID: ${invoice.id_invoice}`);
      console.log(`   🔑 Clave de acceso: ${invoice.access_key}\n`);

      // ===================================
      // PASO 3: Generar XML
      // ===================================
      console.log('📄 PASO 3: Generando XML del comprobante...');
      const xml = this.xmlGenerator.generate(data);
      console.log(`   ✅ XML generado (${xml.length} caracteres)\n`);

      // ===================================
      // PASO 4: Firmar XML con sri-firma-xml
      // ===================================
      console.log('🔐 PASO 4: Firmando XML digitalmente...');
      const signedXml = await this.signXmlWithSriFirmaXml(xml, companyId);
      
      // Guardar XML firmado en BD
      await this.prisma.invoice.update({
        where: { id_invoice: invoiceId },
        data: {
          signed_xml: signedXml,
          status: 'SIGNED'
        }
      });
      console.log('   ✅ XML firmado y guardado en BD\n');

      // ===================================
      // PASO 5: Enviar al SRI (Recepción) - USA sri-firma-xml
      // ===================================
      console.log('📤 PASO 5: Enviando al SRI (Recepción)...');
      
      // Usar función de sri-firma-xml con retry automático
      const recepcionResponse = await SriRetryHelper.executeWithRetry(
        () => sriFunctions.enviarRecepcion(signedXml),
        {
          maxRetries: 3,
          baseDelay: 2000, // 2 segundos
          maxDelay: 10000, // 10 segundos
          backoffFactor: 2
        }
      );
      console.log('   ✅ Comprobante enviado al SRI\n');

      // ===================================
      // PASO 6: Esperar y consultar autorización - USA sri-firma-xml
      // ===================================
      console.log('⏳ PASO 6: Esperando autorización del SRI...');
      console.log('   ⏰ Esperando 5 segundos antes de consultar...');
      await this.sleep(5000);
      
      // Usar función de sri-firma-xml con retry automático
      const authorizationXml = await SriRetryHelper.executeWithRetry(
        () => sriFunctions.consultarAutorizacion(invoice.access_key),
        {
          maxRetries: 3,
          baseDelay: 2000, // 2 segundos
          maxDelay: 10000, // 10 segundos
          backoffFactor: 2
        }
      );
      
      // Parsear respuesta
      const authorizationResponse = this.parseAuthorizationResponse(authorizationXml);

      // ===================================
      // PASO 7: Guardar autorización en BD
      // ===================================
      console.log('💾 PASO 7: Guardando autorización en BD...');
      console.log(`   📊 Estado: ${authorizationResponse.estado}`);
      
      const isAuthorized = authorizationResponse.estado === 'AUTORIZADO';
      
      const updatedInvoice = await this.prisma.invoice.update({
        where: { id_invoice: invoiceId },
        data: {
          authorized_xml: authorizationResponse.comprobante || signedXml,
          authorization_number: authorizationResponse.numeroAutorizacion || null,
          authorization_date: authorizationResponse.fechaAutorizacion || null,
          status: isAuthorized ? 'AUTHORIZED' : 'NOT_AUTHORIZED'
        },
        include: {
          company: true,
          emission_point: {
            include: {
              establishment: true
            }
          },
          customer: true,
          details: {
            include: {
              product: true,
              taxes: true
            }
          },
          taxes: true,
          payments: true
        }
      });

      // ===================================
      // PASO 8: Incrementar secuencial del punto de emisión
      // ===================================
      if (isAuthorized) {
        console.log('🔢 PASO 8: Incrementando secuencial del punto de emisión...');
        const nextSerial = this.incrementSerial(emissionPoint.current_serial);
        
        await this.prisma.emissionPoint.update({
          where: { id_emission_point: emissionPoint.id_emission_point },
          data: { current_serial: nextSerial }
        });
        
        console.log(`   ✅ Secuencial actualizado: ${emissionPoint.current_serial} → ${nextSerial}\n`);

        // ===================================
        // PASO 9: Enviar email al cliente (solo si está autorizada) - ASÍNCRONO
        // ===================================
        // Enviar email de forma asíncrona para no bloquear la respuesta
        // En Render, usar configuración optimizada
        const isRender = process.env.NODE_ENV === 'production' && process.env.RENDER;
        if (isRender) {
          console.log('🚀 Usando configuración optimizada para Render');
        }
        
        this.sendEmailToCustomer(data, updatedInvoice, authorizationResponse.comprobante || signedXml)
          .catch(error => {
            console.error('❌ Error enviando email al cliente:', error.message);
            // En Render, intentar envío simple sin PDF si falla
            if (isRender) {
              console.log('🔄 Intentando envío simple sin PDF...');
              this.sendSimpleEmail(data, updatedInvoice)
                .catch(simpleError => {
                  console.error('❌ Error en envío simple:', simpleError.message);
                });
            }
          });
      }

      console.log('🎉 ========================================');
      console.log('🎉 PROCESO COMPLETADO EXITOSAMENTE');
      console.log('🎉 ========================================\n');

      return {
        success: true,
        invoice: updatedInvoice,
        signed_xml: signedXml,
        authorized_xml: authorizationResponse.comprobante || signedXml,
        authorization_number: authorizationResponse.numeroAutorizacion || null,
        authorization_date: authorizationResponse.fechaAutorizacion || null,
        status: authorizationResponse.estado,
        message: isAuthorized ? 'Factura procesada y autorizada exitosamente' : 'Factura procesada pero no autorizada por el SRI'
      };

    } catch (error: any) {
      console.error('\n❌ ========================================');
      console.error('❌ ERROR EN PROCESO DE FACTURACIÓN');
      console.error('❌ ========================================');
      console.error('Error:', error.message);
      console.error('========================================\n');

      // Marcar factura como error si fue creada
      if (invoiceId) {
        await this.prisma.invoice.update({
          where: { id_invoice: invoiceId },
          data: { status: 'ERROR' }
        }).catch(() => {});
      }

      throw error;
    }
  }

  /**
   * Firma XML usando sri-firma-xml
   */
  private async signXmlWithSriFirmaXml(xmlContent: string, companyId: string): Promise<string> {
    let p12Path: string | null = null;
    let xmlPath: string | null = null;
    let outputPath: string | null = null;

    try {
      // 1. Obtener certificado de BD
      console.log('   📋 Obteniendo certificado de la base de datos...');
      const certificate = await this.prisma.certificate.findFirst({
        where: {
          company_id: companyId,
          is_active: true,
          status: 'ACTIVE'
        }
      });

      if (!certificate) {
        throw new Error('No se encontró certificado digital activo');
      }

       // 2. Desencriptar contraseña
       const password = PasswordEncryption.getDecryptedPassword(certificate.password_encrypted);

      // 3. Guardar certificado temporal
      const p12Buffer = Buffer.from(certificate.certificate_base64, 'base64');
      p12Path = path.join(this.tempDir, `cert_${Date.now()}.p12`);
      fs.writeFileSync(p12Path, p12Buffer);

      // 4. Guardar XML temporal con codificación UTF-8 explícita (ñ, tildes, etc.)
      xmlPath = path.join(this.tempDir, `invoice_${Date.now()}.xml`);
      const xmlWithDeclaration = xmlContent.trimStart().startsWith('<?xml')
        ? xmlContent.trim()
        : `<?xml version="1.0" encoding="UTF-8"?>\n${xmlContent.trim()}`;
      const bom = '\uFEFF'; // BOM UTF-8 para que lectores (p. ej. Java) detecten UTF-8
      fs.writeFileSync(xmlPath, bom + xmlWithDeclaration, 'utf8');

      // 5. Llamar a sri-firma-xml para firmar con timeout
      console.log('   🔏 Ejecutando firma con sri-firma-xml...');
      outputPath = path.join(this.tempDir, `signed_${Date.now()}.xml`);
      let signedXml = await Promise.race([
        sriFunctions.signXMLWithJar(p12Path, password, xmlPath, outputPath),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout: Firma XML tardó más de 2 minutos')), 120000)
        )
      ]);

      // Limpiar el XML: extraer solo el contenido XML válido
      signedXml = this.extractValidXml(signedXml);

      console.log('   ✅ XML firmado exitosamente');
      
      return signedXml;

    } finally {
      // 6. Limpiar TODOS los archivos temporales (cert, invoice y signed)
      this.cleanup([p12Path, xmlPath, outputPath]);
    }
  }

  /**
   * Parsea la respuesta de autorización del SRI
   */
  private parseAuthorizationResponse(xml: string): any {
    // Buscar estado
    const estadoMatch = xml.match(/<estado>([^<]+)<\/estado>/);
    const estado = estadoMatch ? estadoMatch[1] : 'DESCONOCIDO';
    
    // Buscar número de autorización
    const numeroMatch = xml.match(/<numeroAutorizacion>([^<]+)<\/numeroAutorizacion>/);
    const numeroAutorizacion = numeroMatch ? numeroMatch[1] : null;
    
    // Buscar fecha
    const fechaMatch = xml.match(/<fechaAutorizacion>([^<]+)<\/fechaAutorizacion>/);
    const fechaAutorizacion = fechaMatch ? fechaMatch[1] : null;
    
    // Buscar comprobante
    const comprobanteMatch = xml.match(/<comprobante>(<!\[CDATA\[)?([\s\S]*?)(\]\]>)?<\/comprobante>/);
    const comprobante = comprobanteMatch ? comprobanteMatch[2] : xml;
    
    return {
      estado,
      numeroAutorizacion,
      fechaAutorizacion,
      comprobante
    };
  }

  /**
   * Limpia archivos temporales
   */
  private cleanup(paths: (string | null)[]): void {
    paths.forEach(filePath => {
      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
          console.log(`   🗑️  Archivo temporal eliminado: ${path.basename(filePath)}`);
        } catch (error) {
          // Ignorar errores de limpieza
        }
      }
    });
  }

  /**
   * Obtiene y valida el punto de emisión
   */
  private async getAndValidateEmissionPoint(establishmentId: string) {
    const emissionPoint = await this.prisma.emissionPoint.findFirst({
      where: {
        establishment_id: establishmentId,
        is_active: true
      },
      include: {
        establishment: {
          include: {
            company: true
          }
        }
      }
    });

    if (!emissionPoint) {
      throw new Error('Punto de emisión no encontrado o inactivo');
    }

    if (!emissionPoint.establishment.is_active) {
      throw new Error('Establecimiento inactivo');
    }

    if (!emissionPoint.establishment.company.is_active) {
      throw new Error('Empresa inactiva');
    }

    return emissionPoint;
  }

  /**
   * Crea la factura en la base de datos
   */
  private async createInvoiceInDB(data: InvoiceCreateRequest, companyId: string, emissionPoint: any) {
    const { payload } = data;

    // Buscar o crear cliente si viene el ID
    let customerId: string | null = null;
    const existingCustomer = await this.prisma.customer.findFirst({
      where: {
        company_id: companyId,
        identification: payload.customer.identification
      }
    });

    if (existingCustomer) {
      customerId = existingCustomer.id_customer;
    }

    // Verificar si la clave de acceso ya existe
    const existingInvoice = await this.prisma.invoice.findUnique({
      where: { access_key: payload.voucher.keyAccess }
    });

    if (existingInvoice) {
      throw new Error(
        `La clave de acceso ${payload.voucher.keyAccess} ya existe. ` +
        `Use una clave diferente o ejecute: npm run db:reset para limpiar la BD.`
      );
    }

    // Generar número completo de factura: 001-001-000000001
    const invoiceNumber = `${emissionPoint.establishment.establishment_number}-${emissionPoint.emission_number}-${payload.voucher.sequentialDocument}`;

    // Crear factura con todos los detalles
    const invoice = await this.prisma.invoice.create({
      data: {
        company_id: companyId,
        emission_point_id: emissionPoint.id_emission_point,
        customer_id: customerId,
        access_key: payload.voucher.keyAccess,
        status: 'DRAFT',
        signed_xml: '',
        invoice_number: invoiceNumber,
        sequential_number: payload.voucher.sequentialDocument,
        environment: payload.environmentType,
        total: payload.voucher.total,
        total_without_taxes: payload.voucher.totalSinImpuesto,
        total_with_taxes: payload.voucher.total,
        total_discount: payload.voucher.totalDiscount,
        currency: 'DOLAR',
        customer_identification_type: payload.customer.identificationType,
        customer_business_name: payload.customer.socialReason,
        customer_identification: payload.customer.identification,
        customer_address: payload.customer.address,
        emission_date: this.getCurrentDate(),
        establishment_address: payload.voucher.addressEstablishment,
        special_contributor: payload.sender.specialContributor || '',
        required_accounting: payload.sender.requiredAccounting ? 'SI' : 'NO',
        tip: payload.voucher.propina,

        // Crear detalles
        details: {
          create: payload.details.map(detail => ({
            id_detail: randomUUID(), // Generar UUID explícitamente
            main_code: detail.mainCode,
            auxiliary_code: detail.auxiliaryCode || '',
            description: detail.description,
            quantity: detail.amount,
            unit_price: detail.unitValue,
            discount: detail.discount,
            total_without_tax: detail.subtotal,

            // Crear impuestos del detalle
            taxes: {
              create: detail.iva ? [
                {
                  id_detail_tax: randomUUID(), // Generar UUID explícitamente
                  tax_code: detail.iva.codeIva || '2', // IVA
                  percentage_code: detail.iva.tariffCodeIva,
                  rate: this.getIvaTarifa(detail.iva.tariffCodeIva),
                  taxable_base: detail.iva.baseImponible,
                  value: detail.iva.valueIva
                }
              ] : []
            }
          }))
        },

        // Crear resumen de impuestos
        taxes: {
          create: this.calculateTotalTaxes(payload.details).map(tax => ({
            id_tax: randomUUID(), // Generar UUID explícitamente
            ...tax
          }))
        },

        // Crear pagos
        payments: {
          create: await this.createPayments(payload.paymentForms)
        }
      }
    });

    return invoice;
  }

  /**
   * Calcula totales de impuestos agrupados
   */
  private calculateTotalTaxes(details: any[]): any[] {
    const taxMap = new Map<string, { base: number; value: number; code: string }>();

    details.forEach(detail => {
      if (detail.iva) {
        const key = detail.iva.tariffCodeIva;
        if (!taxMap.has(key)) {
          taxMap.set(key, { base: 0, value: 0, code: detail.iva.codeIva || '2' });
        }
        const current = taxMap.get(key)!;
        current.base += detail.iva.baseImponible;
        current.value += detail.iva.valueIva;
      }
    });

    return Array.from(taxMap.entries()).map(([codigo, data]) => ({
      tax_code: data.code, // IVA o el código que venga
      percentage_code: codigo,
      rate: this.getIvaTarifa(codigo),
      taxable_base: data.base,
      value: data.value
    }));
  }

  /**
   * Crea los registros de pagos
   */
  private async createPayments(paymentForms: any[]): Promise<any[]> {
    // Obtener método de pago por código
    const payments = [];
    
    for (const payment of paymentForms) {
      const paymentMethod = await this.prisma.paymentMethod.findUnique({
        where: { code: payment.type }
      });

      if (paymentMethod) {
        payments.push({
          id_payment: randomUUID(), // Generar UUID explícitamente
          payment_method_id: paymentMethod.id_payment_method,
          payment_type: 'SIN_UTILIZACION_SISTEMA_FINANCIERO',
          total: payment.total,
          term: parseInt(payment.plazo) || 0,
          time_unit: payment.timeUnit || 'dias'
        });
      }
    }

    return payments;
  }

  /**
   * Obtiene la tarifa de IVA según código
   */
  private getIvaTarifa(codigo: string): number {
    const tarifas: { [key: string]: number } = {
      '0': 0,    // IVA 0%
      '2': 12,   // IVA 12%
      '3': 14,   // IVA 14%
      '4': 15,   // IVA 15%
      '6': 0,    // No objeto
      '7': 0     // Exento
    };
    return tarifas[codigo] || 0;
  }

  /**
   * Incrementa el número secuencial
   */
  private incrementSerial(currentSerial: string): string {
    const nextNumber = parseInt(currentSerial) + 1;
    return nextNumber.toString().padStart(9, '0');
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

  /**
   * Extrae solo el XML válido del contenido (remueve logs y texto adicional)
   */
  private extractValidXml(content: string): string {
    // Limpiar espacios en blanco
    content = content.trim();
    
    // Buscar el inicio del XML
    const xmlStartIndex = content.indexOf('<?xml');
    if (xmlStartIndex === -1) {
      console.warn('⚠️ No se encontró declaración XML, intentando desde <factura>');
      // Si no hay declaración XML, buscar la etiqueta raíz
      const facturaIndex = content.indexOf('<factura');
      if (facturaIndex !== -1) {
        return content.substring(facturaIndex);
      }
      return content; // Retornar tal cual si no se encuentra nada
    }
    
    // Extraer desde <?xml hasta el final
    return content.substring(xmlStartIndex);
  }

  /**
   * Decodifica entidades XML/HTML a caracteres reales
   */
  private decodeXmlEntities(content: string): string {
    return content
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Envía email al cliente con la factura autorizada
   */
  private async sendEmailToCustomer(
    data: InvoiceCreateRequest, 
    invoice: any, 
    xmlAutorizado: string
  ): Promise<void> {
    try {
      console.log('📧 PASO 9: Enviando email al cliente...');

      // Extraer email de additionalAttributes
      const customerEmail = this.extractEmailFromAdditionalAttributes(data.payload.additionalAttributes);
      
      if (!customerEmail) {
        console.log('   ⚠️ No se encontró email del cliente en additionalAttributes, saltando envío');
        return;
      }

      console.log(`   📬 Email del cliente: ${customerEmail}`);

      // Verificar si estamos en Render
      const isRender = process.env.NODE_ENV === 'production' && process.env.RENDER;
      
      // Normalizar XML autorizado para asegurar archivo válido
      let xmlForEmail = this.extractValidXml(xmlAutorizado).trim();
      // Si vino escapado (&lt;factura&gt;...), decodificar a etiquetas reales
      if (xmlForEmail.includes('&lt;') && !xmlForEmail.includes('<factura')) {
        xmlForEmail = this.decodeXmlEntities(xmlForEmail).trim();
      }
      if (!xmlForEmail.startsWith('<?xml')) {
        xmlForEmail = `<?xml version="1.0" encoding="UTF-8"?>\n${xmlForEmail}`;
      }

      // Generar PDF de la factura (optimizado para Render)
      console.log('📄 Generando PDF de la factura...');
      const xmlData = await XmlParser.parseInvoiceXml(xmlForEmail);
      let pdfBuffer: Buffer | undefined;
      
      if (isRender) {
        console.log('🚀 Render detectado: usando configuración optimizada para PDF');
        try {
          // Intentar generar PDF con timeout reducido
          pdfBuffer = await Promise.race([
            this.pdfGenerator.generateInvoicePdf(xmlData, invoice),
            new Promise<Buffer>((_, reject) => 
              setTimeout(() => reject(new Error('Timeout: Generación de PDF tardó más de 2 minutos')), 120000)
            )
          ]);
          console.log('✅ PDF generado exitosamente en Render');
        } catch (error: any) {
          console.error('❌ Error generando PDF en Render:', error.message);
          console.log('⚠️ Continuando sin PDF en Render');
          pdfBuffer = undefined;
        }
      } else {
        // En desarrollo, usar configuración normal
        console.log('💻 Desarrollo: usando configuración normal para PDF');
        pdfBuffer = await this.pdfGenerator.generateInvoicePdf(xmlData, invoice);
      }
      
      // Generar HTML del RIDE (Representación Impresa)
      const rideHtml = this.generateRideHtml(invoice, xmlData);

      // Enviar email con XML y PDF adjuntos
      await sendInvoiceEmail(
        customerEmail,
        invoice.access_key,
        xmlForEmail,
        rideHtml,
        pdfBuffer, // Puede ser undefined en Render si falla
        {
          business_name: invoice.company?.business_name || 'EMPRESA',
          phone_number: invoice.company?.phone_number || invoice.emission_point?.establishment?.phone_number
        },
        data.payload.customer?.socialReason || this.extractCustomerNameFromAdditionalAttributes(data.payload.additionalAttributes),
        invoice.invoice_number,
        invoice.emission_date
      );

      console.log('   ✅ Email enviado exitosamente al cliente\n');

    } catch (error: any) {
      console.error('   ❌ Error enviando email al cliente:', error.message);
      // No lanzar error para no interrumpir el proceso de facturación
    }
  }

  /**
   * Extrae el email del cliente de additionalAttributes
   */
  private extractEmailFromAdditionalAttributes(additionalAttributes: any[]): string | null {
    if (!additionalAttributes || !Array.isArray(additionalAttributes)) {
      return null;
    }

    const emailAttr = additionalAttributes.find(attr => 
      attr.attribute && attr.attribute.toLowerCase() === 'email' && attr.value
    );

    return emailAttr ? emailAttr.value : null;
  }

  /**
   * Extrae el nombre del cliente de additionalAttributes
   */
  private extractCustomerNameFromAdditionalAttributes(additionalAttributes: any[]): string | null {
    if (!additionalAttributes || !Array.isArray(additionalAttributes)) {
      return null;
    }

    const nameAttr = additionalAttributes.find(attr => 
      attr.attribute && (attr.attribute.toLowerCase() === 'nombre' || attr.attribute.toLowerCase() === 'name') && attr.value
    );

    return nameAttr ? nameAttr.value : null;
  }

  /**
   * Genera HTML del RIDE (Representación Impresa del Documento Electrónico)
   */
  private generateRideHtml(invoice: any, xmlData: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>RIDE - ${invoice.access_key}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 20px; }
          .company-info { margin-bottom: 20px; }
          .invoice-details { margin-bottom: 20px; }
          .items { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .total { font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>REPRESENTACIÓN IMPRESA DEL DOCUMENTO ELECTRÓNICO</h2>
          <h3>RIDE</h3>
        </div>
        
        <div class="company-info">
          <h4>${invoice.company?.business_name || 'EMPRESA'}</h4>
          <p>RUC: ${invoice.company?.identification || ''}</p>
        </div>

        <div class="invoice-details">
          <p><strong>Clave de Acceso:</strong> ${invoice.access_key}</p>
          <p><strong>Número de Autorización:</strong> ${invoice.authorization_number || 'Pendiente'}</p>
          <p><strong>Fecha de Autorización:</strong> ${invoice.authorization_date || 'Pendiente'}</p>
        </div>

        <div class="items">
          <h4>Detalles de la Factura</h4>
          <table>
            <tr>
              <th>Descripción</th>
              <th>Cantidad</th>
              <th>Precio Unit.</th>
              <th>Total</th>
            </tr>
            ${invoice.details?.map((detail: any) => `
              <tr>
                <td>${detail.product?.name || 'Producto'}</td>
                <td>${detail.quantity || 0}</td>
                <td>$${(detail.unit_price || 0).toFixed(2)}</td>
                <td>$${(detail.total || 0).toFixed(2)}</td>
              </tr>
            `).join('') || ''}
          </table>
        </div>

        <div class="total">
          <p><strong>Total: $${(invoice.total_with_taxes || 0).toFixed(2)}</strong></p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Envía email simple sin PDF (para Render cuando falla el envío completo)
   */
  private async sendSimpleEmail(data: any, invoice: any): Promise<void> {
    try {
      const customerEmail = data.payload?.customer?.email;
      if (!customerEmail) {
        console.log('⚠️ No hay email del cliente para envío simple');
        return;
      }

      console.log(`📧 Enviando email simple a: ${customerEmail}`);
      
      // Usar configuración ultra-simple para Render
      const isRender = process.env.NODE_ENV === 'production' && process.env.RENDER;
      
      if (isRender) {
        // En Render, usar configuración mínima
        await this.sendUltraSimpleEmail(customerEmail, invoice);
      } else {
        // En desarrollo, usar configuración normal
        const { sendEmail } = await import('./emailService');
        
        const subject = `Factura Electrónica Autorizada - ${invoice.invoice_number}`;
        const html = `
          <h2>Factura Electrónica Autorizada</h2>
          <p><strong>Número:</strong> ${invoice.invoice_number}</p>
          <p><strong>Clave de Acceso:</strong> ${invoice.access_key}</p>
          <p><strong>Total:</strong> $${(invoice.total || 0).toFixed(2)}</p>
          <p><strong>Estado:</strong> ${invoice.status}</p>
          <p>La factura ha sido autorizada por el SRI.</p>
        `;

        await sendEmail({
          to: customerEmail,
          subject,
          html
        });
      }

      console.log('✅ Email simple enviado exitosamente');
    } catch (error: any) {
      console.error('❌ Error en envío simple:', error.message);
      // En Render, no lanzar error para no bloquear el proceso
      if (process.env.NODE_ENV === 'production' && process.env.RENDER) {
        console.log('⚠️ Continuando sin email en Render');
        return;
      }
      throw error;
    }
  }

  /**
   * Envía email ultra-simple para Render (sin configuración compleja)
   */
  private async sendUltraSimpleEmail(customerEmail: string, invoice: any): Promise<void> {
    try {
      console.log('🚀 Usando configuración ultra-simple para Render');
      
      // Configuración mínima para Render
      const nodemailer = await import('nodemailer');
      
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        // Configuración ultra-mínima
        connectionTimeout: 2000,
        greetingTimeout: 2000,
        socketTimeout: 2000,
        pool: false,
        tls: {
          rejectUnauthorized: false
        }
      });

      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: customerEmail,
        subject: `Factura Autorizada - ${invoice.invoice_number}`,
        html: `
          <h2>Factura Electrónica Autorizada</h2>
          <p><strong>Número:</strong> ${invoice.invoice_number}</p>
          <p><strong>Clave de Acceso:</strong> ${invoice.access_key}</p>
          <p><strong>Total:</strong> $${(invoice.total || 0).toFixed(2)}</p>
          <p><strong>Estado:</strong> ${invoice.status}</p>
        `
      };

      // Envío con timeout de 3 segundos
      const result = await Promise.race([
        transporter.sendMail(mailOptions),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout: Email ultra-simple tardó más de 3 segundos')), 3000)
        )
      ]);

      console.log('✅ Email ultra-simple enviado exitosamente');
      return result;
      
    } catch (error: any) {
      console.error('❌ Error en envío ultra-simple:', error.message);
      // En Render, no lanzar error para no bloquear el proceso
      console.log('⚠️ Continuando sin email en Render');
      return;
    }
  }
}

