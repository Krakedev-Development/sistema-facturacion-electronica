import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '../config/swagger';
import { setupGenerateAccessKeyRoutes } from '../controllers/generateAccessKeyController';
import { setupInvoiceRoutes } from '../controllers/invoiceController';
import { setupCertificateRoutes } from '../controllers/certificateController';
import { EstablishmentController } from '../controllers/establishmentController';
import { setupUserCompanyRoutes } from '../controllers/userCompanyController';
import { setupDocumentTypeRoutes } from '../controllers/documentTypeController';
import { setupCustomerRoutes } from '../controllers/customerController';
import { setupProductRoutes } from '../controllers/productController';
import { setupPaymentMethodRoutes } from '../controllers/paymentMethodController';
import { setupTaxCalculatorRoutes } from '../controllers/taxCalculatorController';
import { setupCompanyRoutes } from '../controllers/companyController';
import { setupRoleRoutes } from '../controllers/roleController';
import { setupEnvironmentRoutes } from '../controllers/environmentController';
import { setupCityRoutes } from '../controllers/cityController';
import { setupIdentificationTypeRoutes } from '../controllers/identificationTypeController';
import { setupCustomerRoutes } from '../controllers/customerController';
import { setupProductRoutes } from '../controllers/productController';
import { setupTaxRateRoutes } from '../controllers/taxRateController';
import { setupTaxTypeRoutes } from '../controllers/taxTypeController';
import { setupTaxPayerTypeRoutes } from '../controllers/taxPayerTypeController';
import { setupProductCategoryRoutes } from '../controllers/productCategoryController';
import { CompanyManagementController } from '../controllers/companyManagementController';
import { UserManagementController } from '../controllers/userManagementController';
import { setupEstablishmentEmissionRoutes } from '../controllers/establishmentEmissionController';
import { authMiddleware } from '../middleware/authMiddleware';
import { setupAuthRoutes } from '../controllers/authController';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

// Cargar variables de entorno
dotenv.config({ path: './config.env' });

const app = express();
const PORT = process.env.PORT || 3000;

// Configurar multer para subir archivos (en memoria)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB máximo
  },
  fileFilter: (req, file, cb) => {
    // Aceptar solo archivos .p12 o .pfx
    if (file.originalname.match(/\.(p12|pfx)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos .p12 o .pfx'));
    }
  }
});

// Middleware para parsear JSON con manejo de errores
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    try {
      JSON.parse(buf.toString());
    } catch (e) {
      throw new Error('JSON malformado');
    }
  }
}));

// Configurar timeout del servidor (5 minutos)
app.use((req, res, next) => {
  req.setTimeout(300000); // 5 minutos en milisegundos
  res.setTimeout(300000); // 5 minutos en milisegundos
  next();
});

// Middleware para logging
app.use((req, res, next) => {
  console.info(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Middleware para CORS (si es necesario)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Swagger UI (pública)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'API Facturación Electrónica',
  customfavIcon: '/favicon.ico'
}));

// Swagger JSON (pública)
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Ruta de salud (pública)
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Auth (pública): emisión de token
setupAuthRoutes(app);

// Aplicar middleware de autenticación a partir de aquí
app.use((req, res, next) => {
  authMiddleware(req, res, next).catch(next);
});

// Configurar rutas de la API de generar clave de acceso (protegidas)
setupGenerateAccessKeyRoutes(app);

// Configurar rutas de la API de facturación (protegidas)
setupInvoiceRoutes(app);

// Configurar rutas de la API de certificados
setupCertificateRoutes(app, upload);

// Configurar rutas de la API de establishments
EstablishmentController.setupEstablishmentRoutes(app);

// Configurar rutas de la API de user-company
setupUserCompanyRoutes(app);

// Configurar rutas de la API de document-types
setupDocumentTypeRoutes(app);

// Configurar rutas de la API de customers
setupCustomerRoutes(app);

// Configurar rutas de la API de products
setupProductRoutes(app);

// Configurar rutas de la API de payment-methods
setupPaymentMethodRoutes(app);

// Configurar rutas de la API de tax-calculator
setupTaxCalculatorRoutes(app);

// Configurar rutas de Company
setupCompanyRoutes(app);
// Configurar rutas de Roles
setupRoleRoutes(app);
// Configurar rutas de Environments
setupEnvironmentRoutes(app);
// Configurar rutas de Cities
setupCityRoutes(app);
// Configurar rutas de Identification Types
setupIdentificationTypeRoutes(app);
// Configurar rutas de Customers
setupCustomerRoutes(app);
// Configurar rutas de Products
setupProductRoutes(app);
// Configurar rutas de Tax Rates
setupTaxRateRoutes(app);
// Configurar rutas de Tax Types
setupTaxTypeRoutes(app);
// Configurar rutas de Tax Payer Types
setupTaxPayerTypeRoutes(app);
// Configurar rutas de Product Categories
setupProductCategoryRoutes(app);

// Configurar rutas de Establishment Emission
setupEstablishmentEmissionRoutes(app);

// Configurar rutas de Company Management
const companyManagementController = new CompanyManagementController();
app.get('/api/company-management', (req: Request, res: Response) => companyManagementController.getAll(req, res));
app.get('/api/company-management/:id', (req: Request, res: Response) => companyManagementController.getById(req, res));
app.delete('/api/company-management/:id', (req: Request, res: Response) => companyManagementController.delete(req, res));

// Configurar rutas de User Management
const userManagementController = new UserManagementController();
app.get('/api/users', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => userManagementController.getAll(req, res));
app.get('/api/users/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => userManagementController.getById(req, res));
app.put('/api/users/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => userManagementController.update(req, res));
app.delete('/api/users/:id', requireRoles(UserRole.ADMINISTRADOR), (req: Request, res: Response) => userManagementController.delete(req, res));

// Middleware para manejo de errores
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof SyntaxError && error.message.includes('JSON')) {
    console.error('Error de JSON malformado:', error);
    return res.status(400).json({
      success: false,
      error: 'JSON malformado',
      message: 'El cuerpo de la petición contiene JSON inválido'
    });
  }
  
  console.error('Error no manejado:', error);
  
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'production' ? 'Error interno' : error.message
  });
});

// Middleware para rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.originalUrl
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.info('\n🚀 ========================================');
  console.info('🚀 SERVIDOR DE FACTURACIÓN ELECTRÓNICA');
  console.info('🚀 ========================================\n');
  console.info(`📡 Puerto: ${PORT}`);
  console.info(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}\n`);
  
  console.info('📋 ENDPOINTS DISPONIBLES:');
  console.info('   📚 Swagger UI:');
  console.info(`      GET  http://localhost:${PORT}/api-docs\n`);
  
  console.info('   🏥 Health Check:');
  console.info(`      GET  http://localhost:${PORT}/health\n`);
  
  console.info('   🔑 Generar Clave de Acceso:');
  console.info(`      POST http://localhost:${PORT}/api/access-key\n`);
  
  console.info('   📄 FACTURAS:');
  console.info(`      POST http://localhost:${PORT}/api/invoices          - Crear y autorizar factura`);
  console.info(`      GET  http://localhost:${PORT}/api/invoices          - Listar facturas`);
  console.info(`      GET  http://localhost:${PORT}/api/invoices/:id      - Obtener factura`);
  console.info(`      GET  http://localhost:${PORT}/api/invoices/:id/xml  - Obtener XML`);
  console.info(`      GET  http://localhost:${PORT}/api/invoices/:id/pdf  - Obtener PDF\n`);
  
  console.info('   🏢 ESTABLISHMENTS:');
  console.info(`      GET  http://localhost:${PORT}/api/establishments/:companyId - Listar por compañía`);
  console.info(`      GET  http://localhost:${PORT}/api/establishments/single/:id - Obtener establishment`);
  console.info(`      PUT  http://localhost:${PORT}/api/establishments/:id - Actualizar información`);
  console.info(`      POST http://localhost:${PORT}/api/establishments/:id/logo - Subir logo (archivo)`);
  console.info(`      POST http://localhost:${PORT}/api/establishments/:id/logo-base64 - Subir logo (Base64)`);
  console.info(`      DELETE http://localhost:${PORT}/api/establishments/:id/logo - Eliminar logo\n`);
  
  console.info('   🏢 ESTABLISHMENTS & EMISSION POINTS:');
  console.info(`      POST http://localhost:${PORT}/api/establishments-emission - Crear establecimiento con punto de emisión`);
  console.info(`      PUT  http://localhost:${PORT}/api/emission-points/:id - Actualizar punto de emisión`);
  console.info(`      DELETE http://localhost:${PORT}/api/emission-points/:id - Eliminar punto de emisión`);
  console.info(`      DELETE http://localhost:${PORT}/api/establishments/:id - Eliminar establecimiento`);
  console.info(`      GET  http://localhost:${PORT}/api/establishments/:id/emission-points - Obtener puntos de emisión del establecimiento\n`);
  
  console.info('   🔐 CERTIFICADOS:');
  console.info(`      POST http://localhost:${PORT}/api/certificates/upload      - Subir .p12 (multipart)`);
  console.info(`      POST http://localhost:${PORT}/api/certificates/upload-json - Subir base64 (JSON)`);
  console.info(`      GET  http://localhost:${PORT}/api/certificates?company_id=xxx - Listar`);
  console.info(`      DELETE http://localhost:${PORT}/api/certificates/:id       - Eliminar\n`);
  
  console.info('   👤 USER-COMPANY:');
  console.info(`      GET  http://localhost:${PORT}/api/user-company/:identification - Obtener info compañía`);
  console.info(`      GET  http://localhost:${PORT}/api/user-company/:identification/full - Info completa`);
  console.info(`      GET  http://localhost:${PORT}/api/user-company/:identification/establishments - Listar establecimientos\n`);
  
  console.info('   📋 DOCUMENT-TYPES:');
  console.info(`      GET  http://localhost:${PORT}/api/document-types - Listar todos los tipos`);
  console.info(`      GET  http://localhost:${PORT}/api/document-types/:code - Obtener por código\n`);
  
  console.info('   👥 CUSTOMERS:');
  console.info(`      GET  http://localhost:${PORT}/api/customers/:companyId/:identification - Obtener por compañía e ID`);
  console.info(`      GET  http://localhost:${PORT}/api/customers/company/:companyId - Listar por compañía`);
  console.info(`      GET  http://localhost:${PORT}/api/customers/search/:identification - Buscar por identificación`);
  console.info(`      GET  http://localhost:${PORT}/api/customers/:id - Obtener por ID\n`);
  
  console.info('   📦 PRODUCTS:');
  console.info(`      GET  http://localhost:${PORT}/api/products/:companyId/:mainCode - Obtener por compañía y código`);
  console.info(`      GET  http://localhost:${PORT}/api/products/company/:companyId - Listar por compañía`);
  console.info(`      GET  http://localhost:${PORT}/api/products/:id - Obtener por ID (incluye impuestos)\n`);
  
  console.info('   💳 PAYMENT-METHODS:');
  console.info(`      GET  http://localhost:${PORT}/api/payment-methods - Listar todos los métodos`);
  console.info(`      GET  http://localhost:${PORT}/api/payment-methods/:code - Obtener por código`);
  console.info(`      GET  http://localhost:${PORT}/api/payment-methods/id/:id - Obtener por ID\n`);
  
  console.info('   🧮 TAX-CALCULATOR:');
  console.info(`      POST http://localhost:${PORT}/api/tax-calculator/calculate - Calcular impuestos de un producto`);
  console.info(`      POST http://localhost:${PORT}/api/tax-calculator/calculate-multiple - Calcular múltiples productos\n`);
  
  console.info('   🏭 COMPANIES:');
  console.info(`      POST http://localhost:${PORT}/api/companies - Crear nueva compañía con usuario`);
  console.info(`      GET  http://localhost:${PORT}/api/companies - Listar todas las compañías`);
  console.info(`      GET  http://localhost:${PORT}/api/companies/:id - Obtener compañía por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/companies/:id - Actualizar compañía`);
  console.info(`      GET  http://localhost:${PORT}/api/companies/ruc/:ruc - Obtener compañía por RUC\n`);
  
  console.info('   👥 ROLES:');
  console.info(`      POST http://localhost:${PORT}/api/roles - Crear nuevo rol`);
  console.info(`      GET  http://localhost:${PORT}/api/roles/active - Listar roles activos`);
  console.info(`      GET  http://localhost:${PORT}/api/roles/:id - Obtener rol por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/roles/:id - Actualizar rol`);
  console.info(`      DELETE http://localhost:${PORT}/api/roles/:id - Desactivar rol\n`);
  console.info('   🌍 ENVIRONMENTS:');
  console.info(`      POST http://localhost:${PORT}/api/environments - Crear nuevo environment`);
  console.info(`      GET  http://localhost:${PORT}/api/environments - Listar todos los environments`);
  console.info(`      GET  http://localhost:${PORT}/api/environments/:id - Obtener environment por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/environments/:id - Actualizar environment\n`);
  console.info('   🏙️ CITIES:');
  console.info(`      GET  http://localhost:${PORT}/api/cities - Listar todas las ciudades`);
  console.info(`      GET  http://localhost:${PORT}/api/cities?search=query - Buscar ciudades por letras`);
  console.info(`      GET  http://localhost:${PORT}/api/cities/search/:query - Búsqueda específica de ciudades`);
  console.info(`      GET  http://localhost:${PORT}/api/cities/:id - Obtener ciudad por ID\n`);
  console.info('   🆔 IDENTIFICATION TYPES:');
  console.info(`      POST http://localhost:${PORT}/api/identification-types - Crear nuevo tipo de identificación`);
  console.info(`      GET  http://localhost:${PORT}/api/identification-types - Listar todos los tipos de identificación`);
  console.info(`      GET  http://localhost:${PORT}/api/identification-types/:id - Obtener tipo de identificación por ID\n`);
  console.info('   👥 CUSTOMERS:');
  console.info(`      POST http://localhost:${PORT}/api/customers - Crear nuevo cliente`);
  console.info(`      PUT  http://localhost:${PORT}/api/customers/:id - Actualizar cliente\n`);
  console.info('   📦 PRODUCTS:');
  console.info(`      POST http://localhost:${PORT}/api/products - Crear nuevo producto`);
  console.info(`      PUT  http://localhost:${PORT}/api/products/:id - Actualizar producto\n`);
  console.info('   💰 TAX RATES:');
  console.info(`      POST http://localhost:${PORT}/api/tax-rates - Crear nueva tasa de impuesto`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-rates - Listar todas las tasas de impuestos`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-rates/:id - Obtener tasa de impuesto por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/tax-rates/:id - Actualizar tasa de impuesto`);
  console.info(`      DELETE http://localhost:${PORT}/api/tax-rates/:id - Eliminar tasa de impuesto de la base de datos\n`);
  console.info('   🏷️ TAX TYPES:');
  console.info(`      POST http://localhost:${PORT}/api/tax-types - Crear nuevo tipo de impuesto`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-types - Listar todos los tipos de impuestos`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-types/:id - Obtener tipo de impuesto por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/tax-types/:id - Actualizar tipo de impuesto`);
  console.info(`      DELETE http://localhost:${PORT}/api/tax-types/:id - Eliminar tipo de impuesto de la base de datos\n`);
  console.info('   👤 TAX PAYER TYPES:');
  console.info(`      POST http://localhost:${PORT}/api/tax-payer-types - Crear nuevo tipo de contribuyente`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-payer-types - Listar todos los tipos de contribuyentes`);
  console.info(`      GET  http://localhost:${PORT}/api/tax-payer-types/:id - Obtener tipo de contribuyente por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/tax-payer-types/:id - Actualizar tipo de contribuyente`);
  console.info(`      DELETE http://localhost:${PORT}/api/tax-payer-types/:id - Eliminar tipo de contribuyente de la base de datos\n`);
  console.info('   📂 PRODUCT CATEGORIES:');
  console.info(`      POST http://localhost:${PORT}/api/product-categories - Crear nueva categoría de producto`);
  console.info(`      GET  http://localhost:${PORT}/api/product-categories - Listar todas las categorías de productos`);
  console.info(`      GET  http://localhost:${PORT}/api/product-categories/:id - Obtener categoría de producto por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/product-categories/:id - Actualizar categoría de producto`);
  console.info(`      DELETE http://localhost:${PORT}/api/product-categories/:id - Eliminar categoría de producto de la base de datos\n`);
  
  console.info('   🏢 COMPANY MANAGEMENT:');
  console.info(`      GET  http://localhost:${PORT}/api/company-management - Listar todas las empresas (con paginación)`);
  console.info(`      GET  http://localhost:${PORT}/api/company-management/:id - Obtener empresa por ID`);
  console.info(`      DELETE http://localhost:${PORT}/api/company-management/:id - Eliminar empresa\n`);
  
  console.info('   👤 USER MANAGEMENT:');
  console.info(`      GET  http://localhost:${PORT}/api/users - Listar todos los usuarios (con paginación)`);
  console.info(`      GET  http://localhost:${PORT}/api/users/:id - Obtener usuario por ID`);
  console.info(`      PUT  http://localhost:${PORT}/api/users/:id - Actualizar usuario`);
  console.info(`      DELETE http://localhost:${PORT}/api/users/:id - Eliminar usuario\n`);
  
  console.info('========================================\n');
});

export default app;
