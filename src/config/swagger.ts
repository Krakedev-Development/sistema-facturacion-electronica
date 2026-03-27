import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sistema de Facturación Electrónica - Ecuador SRI',
      version: '3.0.0',
      description: `
        API completa para facturación electrónica que cumple con los estándares del 
        Servicio de Rentas Internas (SRI) de Ecuador.
        
        ## Características:
        - ✅ Creación y autorización de facturas electrónicas
        - ✅ Firma digital XAdES-BES
        - ✅ Generación de XML según formato SRI
        - ✅ Generación de PDF profesional
        - ✅ Gestión de productos, clientes y empresas
        - ✅ Soporte multi-empresa (multi-tenancy)
        - ✅ Múltiples impuestos por producto (IVA, ICE, IRBPNR)
      `,
      contact: {
        name: 'Soporte Técnico',
        email: 'contabilidad.kotkasoft@gmail.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de Desarrollo'
      },
      {
        url: 'https://tu-app.onrender.com',
        description: 'Servidor de Producción'
      }
    ],
    tags: [
      {
        name: 'Health',
        description: 'Endpoints de verificación del servicio'
      },
      {
        name: 'Invoices',
        description: 'Gestión de facturas electrónicas'
      },
      {
        name: 'Access Key',
        description: 'Generación de claves de acceso SRI'
      },
      {
        name: 'User-Company',
        description: 'Información de compañías por usuario'
      },
      {
        name: 'Customers',
        description: 'Gestión de clientes'
      },
      {
        name: 'Products',
        description: 'Gestión de productos e impuestos'
      },
      {
        name: 'Payment Methods',
        description: 'Catálogo de métodos de pago SRI'
      },
      {
        name: 'Document Types',
        description: 'Catálogo de tipos de documentos SRI'
      },
      {
        name: 'Establishments',
        description: 'Gestión de establecimientos'
      },
      {
        name: 'Certificates',
        description: 'Gestión de certificados digitales .p12'
      }
    ],
    components: {
      schemas: {
        SuccessResponse: {
          type: 'object',
          properties: {
            code: {
              type: 'string',
              example: '200'
            },
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string'
            },
            data: {
              type: 'object'
            }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string'
            },
            error: {
              type: 'string'
            }
          }
        },
        Invoice: {
          type: 'object',
          properties: {
            tipoDocumento: { type: 'string', example: 'string' },
            razonSocial: { type: 'string', example: 'string' },
            fechaEmision: { type: 'string', example: 'string (DD/MM/YYYY)' },
            numeroFactura: { type: 'string', example: 'string (XXX-XXX-XXXXXXXXX)' },
            razonSocialComprador: { type: 'string', example: 'string' },
            claveAcceso: { type: 'string', example: 'string (49 dígitos)' },
            subtotal: { type: 'string', example: 'string (decimal)' },
            status: { type: 'string', example: 'string' }
          }
        },
        Customer: {
          type: 'object',
          properties: {
            id_customer: { type: 'string', format: 'uuid', example: 'string (UUID)' },
            identification: { type: 'string', example: 'string (10 o 13 dígitos)' },
            identificationType: { type: 'string', example: 'string (2 dígitos)' },
            identificationTypeName: { type: 'string', example: 'string' },
            business_name: { type: 'string', example: 'string' },
            email: { type: 'string', example: 'string (email)' },
            phone_number: { type: 'string', example: 'string (10 dígitos)' },
            address: { type: 'string', example: 'string' },
            tax_payer_type: { type: 'string', example: 'string (2 dígitos)' },
            tax_payer_type_name: { type: 'string', example: 'string' },
            is_active: { type: 'boolean', example: true }
          }
        },
        Product: {
          type: 'object',
          properties: {
            id_product: { type: 'string', format: 'uuid', example: 'string (UUID)' },
            main_code: { type: 'string', example: 'string' },
            auxiliary_code: { type: 'string', example: 'string (opcional)' },
            name: { type: 'string', example: 'string' },
            current_price: { type: 'number', example: 0.00 },
            taxes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tariffCodeIva: { type: 'string', example: 'string' },
                  codeIva: { type: 'string', example: 'string' },
                  tax_type: { type: 'string', example: 'string' },
                  rate: { type: 'number', example: 0 },
                  description: { type: 'string', example: 'string' }
                }
              }
            }
          }
        },
        PaymentMethod: {
          type: 'object',
          properties: {
            id_payment_method: { type: 'string', format: 'uuid', example: 'string (UUID)' },
            code: { type: 'string', example: 'string (2 dígitos)' },
            name: { type: 'string', example: 'string' },
            description: { type: 'string', example: 'string' }
          }
        },
        DocumentType: {
          type: 'object',
          properties: {
            id_document_type: { type: 'string', format: 'uuid', example: 'string (UUID)' },
            code: { type: 'string', example: 'string (2 dígitos)' },
            name: { type: 'string', example: 'string' },
            description: { type: 'string', example: 'string' }
          }
        }
      }
    }
  },
  apis: ['./src/config/swagger.routes.ts']
};

export const swaggerSpec = swaggerJsdoc(options);
