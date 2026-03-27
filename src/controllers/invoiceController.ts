import { Request, Response } from 'express';
import { InvoiceProcessingService } from '../services/invoiceProcessingService';
import { InvoiceCreateRequest } from '../types/invoice.types';
import { PdfGeneratorService } from '../services/pdfGeneratorService';
import { XmlParser } from '../utils/xmlParser';
import xml2js from 'xml2js';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

/**
 * Controlador de Facturas
 * Maneja los endpoints de la API de facturación
 */
export class InvoiceController {
  private processingService: InvoiceProcessingService;
  private pdfGeneratorService: PdfGeneratorService;

  constructor() {
    this.processingService = new InvoiceProcessingService();
    this.pdfGeneratorService = new PdfGeneratorService();
  }

  /**
   * POST /api/invoices
   * Crea, firma y autoriza una factura completa
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      console.log('\n🎯 Nueva solicitud de facturación recibida');
      console.log('📋 Datos del request:', JSON.stringify(req.body, null, 2));

      // Validar body
      if (!req.body || !req.body.establishment_id || !req.body.payload) {
        res.status(400).json({
          success: false,
          error: 'Datos incompletos: se requiere establishment_id y payload'
        });
        return;
      }

      const invoiceData: InvoiceCreateRequest = req.body;

      // TODO: Obtener companyId del token JWT
      // Por ahora, obtenerlo del establecimiento
      const emissionPoint = await this.processingService['prisma'].emissionPoint.findFirst({
        where: { establishment_id: invoiceData.establishment_id },
        include: { establishment: true }
      });

      if (!emissionPoint) {
        res.status(404).json({
          success: false,
          error: 'Establecimiento no encontrado'
        });
        return;
      }

      const companyId = emissionPoint.establishment.company_id;

      // Procesar factura completa
      const result = await this.processingService.processInvoice(invoiceData, companyId);

      // Respuesta simplificada
      res.status(200).json({
        code: "200",
        message: result.message,
        status: result.status,
        invoice_number: result.invoice.invoice_number,
        authorization_number: result.authorization_number || null,
        authorization_date: result.authorization_date || null
      });

    } catch (error: any) {
      console.error('❌ Error en InvoiceController.create:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al procesar factura',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/invoices
   * Lista las facturas (formato simplificado)
   * Query params: company_id (OBLIGATORIO), status, fechaDesde (yyyy-mm-dd), fechaHasta (yyyy-mm-dd), customer_identification, limit, offset, page
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const { status, fechaDesde, fechaHasta, limit = 50, offset, page, company_id, customer_identification } = req.query;
      
      // Validar que company_id sea obligatorio
      if (!company_id) {
        res.status(400).json({
          success: false,
          error: 'company_id es obligatorio para listar facturas'
        });
        return;
      }
      
      // Calcular offset basado en page si se proporciona
      let calculatedOffset = Number(offset) || 0;
      const limitNum = Number(limit);
      
      if (page) {
        const pageNum = Number(page);
        if (pageNum > 0) {
          calculatedOffset = (pageNum - 1) * limitNum;
        }
      }

      const where: any = {};
      
      // Filtro por company_id (obligatorio)
      where.company_id = company_id;
      console.log(`🔍 Filtro company_id: ${company_id}`);
      
      // Filtro por estado
      if (status) {
        where.status = status;
      }

      // Filtro por cédula del cliente
      if (customer_identification) {
        where.customer_identification = customer_identification;
        console.log(`🔍 Filtro customer_identification: ${customer_identification}`);
      }

      // Filtro por rango de fechas (usando created_at porque emission_date es String)
      if (fechaDesde || fechaHasta) {
        where.created_at = {};
        
        if (fechaDesde) {
          // Convertir yyyy-mm-dd a DateTime de inicio del día
          const dateFrom = this.parseISODateToDateTime(fechaDesde as string, true);
          if (dateFrom) {
            where.created_at.gte = dateFrom;
            console.log(`🔍 Filtro fechaDesde: ${fechaDesde} → ${dateFrom.toISOString()}`);
          }
        }
        
        if (fechaHasta) {
          // Convertir yyyy-mm-dd a DateTime (inicio del día SIGUIENTE para usar lt)
          const dateTo = this.parseISODateToDateTime(fechaHasta as string, false);
          if (dateTo) {
            where.created_at.lt = dateTo;  // Cambiado de lte a lt
            console.log(`🔍 Filtro fechaHasta: ${fechaHasta} → < ${dateTo.toISOString()}`);
          }
        }
      }

      const [invoices, total] = await Promise.all([
        this.processingService['prisma'].invoice.findMany({
          where,
          include: {
            company: true,
            customer: true,
            document_type: true
          },
          orderBy: { created_at: 'desc' },
          take: limitNum,
          skip: calculatedOffset
        }),
        this.processingService['prisma'].invoice.count({ where })
      ]);

      // Debug: Mostrar fechas de facturas encontradas
      if (fechaDesde || fechaHasta) {
        console.log(`📊 Facturas encontradas: ${invoices.length}`);
        invoices.forEach(inv => {
          console.log(`  - ID: ${inv.id_invoice.substring(0, 8)}... | created_at: ${inv.created_at.toISOString()}`);
        });
      }

      // Mapear a formato simplificado
      const simplifiedData = invoices.map(invoice => ({
        tipoDocumento: invoice.document_type?.name || 'Factura',
        razonSocial: invoice.company?.business_name || '',
        fechaEmision: this.formatDate(invoice.emission_date),
        numeroFactura: invoice.invoice_number || `${invoice.sequential_number}`,
        razonSocialComprador: invoice.customer_business_name || invoice.customer?.business_name || '',
        identificadorComprador: invoice.customer_identification,
        claveAcceso: invoice.access_key,
        total: invoice.total.toFixed(2),
        status: invoice.status
      }));

      // Calcular metadatos de paginación
      const currentPage = page ? Number(page) : Math.floor(calculatedOffset / limitNum) + 1;
      const totalPages = Math.ceil(total / limitNum);
      const hasNext = currentPage < totalPages;
      const hasPrev = currentPage > 1;

      res.json({
        code: "200",
        success: true,
        data: simplifiedData,
        pagination: {
          total,
          limit: limitNum,
          offset: calculatedOffset,
          currentPage,
          totalPages,
          hasNext,
          hasPrev,
          // Información adicional para navegación
          nextPage: hasNext ? currentPage + 1 : null,
          prevPage: hasPrev ? currentPage - 1 : null
        }
      });

    } catch (error: any) {
      console.error('❌ Error en InvoiceController.list:', error);

      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * GET /api/invoices/:accessKey
   * Obtiene una factura por clave de acceso (formato simplificado)
   */
  async getByAccessKey(req: Request, res: Response): Promise<void> {
    try {
      const { accessKey } = req.params;

      const invoice = await this.processingService['prisma'].invoice.findUnique({
        where: { access_key: accessKey },
        include: {
          company: true,
          customer: true,
          document_type: true
        }
      });

      if (!invoice) {
        res.status(404).json({
          success: false,
          error: 'Factura no encontrada'
        });
        return;
      }

      // Formato simplificado
      const simplifiedData = {
        tipoDocumento: invoice.document_type?.name || 'Factura',
        razonSocial: invoice.company?.business_name || '',
        fechaEmision: this.formatDate(invoice.emission_date),
        numeroFactura: invoice.invoice_number || `${invoice.sequential_number}`,
        razonSocialComprador: invoice.customer_business_name || invoice.customer?.business_name || '',
        identificadorComprador: invoice.customer_identification,
        claveAcceso: invoice.access_key,
        total: invoice.total.toFixed(2),
        status: invoice.status
      };

      res.json({
        code: "200",
        success: true,
        data: simplifiedData
      });

    } catch (error: any) {
      console.error('❌ Error en InvoiceController.getByAccessKey:', error);

      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * GET /api/invoices/:accessKey/xml
   * Obtiene el XML autorizado de una factura por clave de acceso
   */
  async getXml(req: Request, res: Response): Promise<void> {
    try {
      const { accessKey } = req.params;

      const invoice = await this.processingService['prisma'].invoice.findUnique({
        where: { access_key: accessKey },
        select: {
          authorized_xml: true,
          signed_xml: true,
          status: true,
          access_key: true
        }
      });

      if (!invoice) {
        res.status(404).json({
          success: false,
          error: 'Factura no encontrada'
        });
        return;
      }

      let xml = invoice.authorized_xml || invoice.signed_xml;

      if (!xml) {
        res.status(404).json({
          success: false,
          error: 'XML no disponible'
        });
        return;
      }

      // Limpiar el XML usando XmlParser
      xml = XmlParser.cleanXml(xml);

      // Verificar que el XML comience correctamente
      if (!xml.startsWith('<?xml')) {
        console.error('⚠️ XML no comienza con <?xml');
        console.error('Primeros 100 caracteres:', xml.substring(0, 100));
      }

      // Generar nombre del archivo: factura_[clave-acceso].xml
      const fileName = `factura_${accessKey}.xml`;

      // Headers para forzar la descarga del archivo
      res.set({
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': Buffer.byteLength(xml, 'utf8')
      });
      
      res.send(xml);

    } catch (error: any) {
      console.error('❌ Error en InvoiceController.getXml:', error);

      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * GET /api/invoices/:accessKey/pdf
   * Genera y descarga PDF de una factura por clave de acceso
   * 
   * @example
   * GET /api/invoices/1010202501171932913600110010010000000088506806910/pdf
   * 
   * Respuesta: Descarga automática de archivo PDF profesional
   */
  async getPdf(req: Request, res: Response): Promise<void> {
    try {
      const { accessKey } = req.params;
      console.log(`📄 Generando PDF para factura: ${accessKey}`);

      // Buscar la factura en la base de datos
      const invoice = await this.processingService['prisma'].invoice.findUnique({
        where: { access_key: accessKey },
        include: {
          company: true,
          emission_point: {
            include: {
              establishment: true
            }
          }
        }
      });

      if (!invoice) {
        res.status(404).json({
          success: false,
          error: 'Factura no encontrada'
        });
        return;
      }

      // Obtener XML autorizado o firmado
      let xmlContent = invoice.authorized_xml || invoice.signed_xml;
      
      if (!xmlContent) {
        res.status(404).json({
          success: false,
          error: 'XML no disponible para generar PDF'
        });
        return;
      }

      // Parsear XML usando la utilidad
      const xmlData = await XmlParser.parseInvoiceXml(xmlContent);

      // Validar que el XML sea válido
      if (!XmlParser.validateInvoiceXml(xmlData)) {
        res.status(400).json({
          success: false,
          error: 'XML de factura inválido o incompleto'
        });
        return;
      }

      // Generar PDF usando el servicio profesional
      const pdfBuffer = await this.pdfGeneratorService.generateInvoicePdf(xmlData, invoice);

      // Generar nombre del archivo descriptivo
      const fileName = `factura_${accessKey}.pdf`;

      console.log(`✅ PDF generado exitosamente: ${fileName} (${pdfBuffer.length} bytes)`);

      // Headers para forzar la descarga del archivo
      res.set({
        'Content-Type': 'application/pdf; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': pdfBuffer.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.send(pdfBuffer);

    } catch (error: any) {
      console.error('❌ Error en InvoiceController.getPdf:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al generar PDF'
      });
    }
  }

  /**
   * GET /health
   * Health check del servicio de facturación
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.json({
      code: "200",
      success: true,
      message: 'Servicio de facturación operativo',
      timestamp: new Date().toISOString(),
      endpoints: {
        create: 'POST /api/invoices',
        list: 'GET /api/invoices',
        getByAccessKey: 'GET /api/invoices/:accessKey',
        getXml: 'GET /api/invoices/:accessKey/xml',
        getPdf: 'GET /api/invoices/:accessKey/pdf'
      }
    });
  }

  /**
   * Convierte string dd/mm/yyyy a DateTime para filtrado
   * @param dateStr - Fecha en formato dd/mm/yyyy
   * @param startOfDay - Si es true, retorna inicio del día (00:00:00), si es false, retorna INICIO del día siguiente
   */
  private parseDateToDateTime(dateStr: string, startOfDay: boolean): Date | null {
    try {
      // Validar formato dd/mm/yyyy
      const dateRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
      const match = dateStr.match(dateRegex);
      
      if (!match) {
        return null;
      }

      const [, day, month, year] = match;
      
      // Crear objeto Date en UTC
      if (startOfDay) {
        // Inicio del día: 00:00:00.000 UTC
        return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 0, 0, 0, 0));
      } else {
        // Para fechaHasta: usar inicio del día SIGUIENTE y filtrar con "lt" (less than)
        // Esto asegura que SOLO incluye hasta las 23:59:59.999 del día especificado
        return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + 1, 0, 0, 0, 0));
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Convierte una fecha en formato ISO (yyyy-mm-dd) a DateTime
   * @param dateStr - Fecha en formato yyyy-mm-dd
   * @param startOfDay - Si es true, retorna inicio del día (00:00:00), si es false, retorna inicio del día siguiente
   * @returns Date object o null si el formato es inválido
   */
  private parseISODateToDateTime(dateStr: string, startOfDay: boolean): Date | null {
    try {
      // Validar formato yyyy-mm-dd
      const dateRegex = /^(\d{4})-(\d{2})-(\d{2})$/;
      const match = dateStr.match(dateRegex);
      
      if (!match) {
        return null;
      }

      const [, year, month, day] = match;
      
      // Crear objeto Date en UTC
      if (startOfDay) {
        // Inicio del día: 00:00:00.000 UTC
        return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 0, 0, 0, 0));
      } else {
        // Para fechaHasta: usar inicio del día SIGUIENTE y filtrar con "lt" (less than)
        // Esto asegura que SOLO incluye hasta las 23:59:59.999 del día especificado
        return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + 1, 0, 0, 0, 0));
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Formatea una fecha a formato ISO (yyyy-mm-dd)
   * @param dateStr - Fecha en formato string (dd/mm/yyyy o ISO)
   * @returns Fecha formateada en yyyy-mm-dd
   */
  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    
    // Si ya está en formato yyyy-mm-dd, retornarlo directamente
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    
    // Si es dd/mm/yyyy, convertir a yyyy-mm-dd
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const [day, month, year] = dateStr.split('/');
      return `${year}-${month}-${day}`;
    }
    
    // Si es ISO o cualquier otro formato, convertir a yyyy-mm-dd
    try {
      const date = new Date(dateStr);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (error) {
      return dateStr;
    }
  }

}

/**
 * Configurar rutas del controlador
 */
export function setupInvoiceRoutes(router: any): void {
  const controller = new InvoiceController();

  // Health check (PRIMERO - antes de :accessKey para que no lo capture)
  router.get('/api/invoices/health', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res));
  
  // Rutas de facturas
  router.post('/api/invoices', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.create(req, res));
  router.get('/api/invoices', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.list(req, res));
  router.get('/api/invoices/:accessKey/xml', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getXml(req, res));
  router.get('/api/invoices/:accessKey/pdf', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getPdf(req, res));
  router.get('/api/invoices/:accessKey', requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.getByAccessKey(req, res)); // ÚLTIMO
}
