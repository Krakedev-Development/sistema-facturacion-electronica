/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Health check del servidor
 *     description: Verifica que el servidor esté funcionando correctamente
 *     responses:
 *       200:
 *         description: Servidor funcionando
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "string"
 *                 timestamp:
 *                   type: string
 *                   example: "string (ISO 8601)"
 *                 environment:
 *                   type: string
 *                   example: "string"
 */

/**
 * @swagger
 * /api/access-key:
 *   post:
 *     tags: [Access Key]
 *     summary: Generar clave de acceso SRI
 *     description: Genera una clave de acceso de 49 dígitos según estándares SRI
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ruc
 *               - codeDocumentType
 *               - codeEnvironment
 *               - sequentialInvoice
 *               - pointCode
 *               - establishmentCode
 *             properties:
 *               ruc:
 *                 type: string
 *                 example: "string (13 dígitos)"
 *               codeDocumentType:
 *                 type: string
 *                 example: "string (2 dígitos)"
 *               codeEnvironment:
 *                 type: string
 *                 example: "string (1 dígito)"
 *               sequentialInvoice:
 *                 type: string
 *                 example: "string (9 dígitos)"
 *               pointCode:
 *                 type: string
 *                 example: "string (3 dígitos)"
 *               establishmentCode:
 *                 type: string
 *                 example: "string (3 dígitos)"
 *     responses:
 *       200:
 *         description: Clave generada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 status:
 *                   type: string
 *                   example: "string"
 *                 message:
 *                   type: string
 *                   example: "string"
 *                 data:
 *                   type: string
 *                   example: "string (49 dígitos)"
 */

/**
 * @swagger
 * /api/invoices:
 *   post:
 *     tags: [Invoices]
 *     summary: Crear y autorizar factura
 *     description: |
 *       Crea una factura, genera XML, firma digitalmente y envía al SRI para autorización.
 *       
 *       **Escenarios de Impuestos:**
 *       - Solo IVA
 *       - ICE + IVA
 *       - ICE + IVA + IRBPNR
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - establishment_id
 *               - payload
 *             properties:
 *               establishment_id:
 *                 type: string
 *                 format: uuid
 *                 example: "string (UUID)"
 *               payload:
 *                 type: object
 *                 required:
 *                   - environmentType
 *                   - sender
 *                   - voucher
 *                   - customer
 *                   - details
 *                   - paymentForms
 *                 properties:
 *                   environmentType:
 *                     type: string
 *                     enum: ["1", "2"]
 *                     description: "1=Pruebas, 2=Producción"
 *                     example: "string (1 o 2)"
 *                   sender:
 *                     type: object
 *                     required:
 *                       - identification
 *                       - identificationType
 *                       - socialReason
 *                       - mainAddress
 *                       - requiredAccounting
 *                     properties:
 *                       identification:
 *                         type: string
 *                         example: "string (13 dígitos)"
 *                       identificationType:
 *                         type: string
 *                         example: "string (2 dígitos)"
 *                       socialReason:
 *                         type: string
 *                         example: "string"
 *                       mainAddress:
 *                         type: string
 *                         example: "string"
 *                       specialContributor:
 *                         type: string
 *                         example: "string (opcional)"
 *                       requiredAccounting:
 *                         type: boolean
 *                         example: false
 *                   voucher:
 *                     type: object
 *                     required:
 *                       - keyAccess
 *                       - sequentialDocument
 *                       - typeDocument
 *                       - addressEstablishment
 *                       - pointCode
 *                       - establishmentCode
 *                       - propina
 *                       - totalSinImpuesto
 *                       - totalDiscount
 *                       - total
 *                     properties:
 *                       keyAccess:
 *                         type: string
 *                         description: "Clave de acceso de 49 dígitos"
 *                         example: "string (49 dígitos)"
 *                       sequentialDocument:
 *                         type: string
 *                         example: "string (9 dígitos)"
 *                       typeDocument:
 *                         type: string
 *                         example: "string (2 dígitos)"
 *                       addressEstablishment:
 *                         type: string
 *                         example: "string"
 *                       pointCode:
 *                         type: string
 *                         example: "string (3 dígitos)"
 *                       establishmentCode:
 *                         type: string
 *                         example: "string (3 dígitos)"
 *                       propina:
 *                         type: number
 *                         example: 0.00
 *                       totalSinImpuesto:
 *                         type: number
 *                         example: 0.00
 *                       totalDiscount:
 *                         type: number
 *                         example: 0.00
 *                       total:
 *                         type: number
 *                         example: 0.00
 *                   customer:
 *                     type: object
 *                     required:
 *                       - identification
 *                       - identificationType
 *                       - socialReason
 *                       - address
 *                     properties:
 *                       identification:
 *                         type: string
 *                         example: "string (10 o 13 dígitos)"
 *                       identificationType:
 *                         type: string
 *                         example: "string (2 dígitos)"
 *                       socialReason:
 *                         type: string
 *                         example: "string"
 *                       address:
 *                         type: string
 *                         example: "string"
 *                   details:
 *                     type: array
 *                     description: |
 *                       Array de productos/servicios.
 *                       Cada detalle puede tener: solo IVA, ICE+IVA, o ICE+IVA+IRBPNR
 *                     items:
 *                       type: object
 *                       required:
 *                         - mainCode
 *                         - description
 *                         - unitValue
 *                         - amount
 *                         - discount
 *                         - subtotal
 *                         - total
 *                       properties:
 *                         mainCode:
 *                           type: string
 *                           example: "string"
 *                         auxiliaryCode:
 *                           type: string
 *                           example: "string (opcional)"
 *                         description:
 *                           type: string
 *                           example: "string"
 *                         unitValue:
 *                           type: number
 *                           example: 0.00
 *                         amount:
 *                           type: number
 *                           example: 0.0
 *                         discount:
 *                           type: number
 *                           example: 0.00
 *                         subtotal:
 *                           type: number
 *                           example: 0.00
 *                         total:
 *                           type: number
 *                           example: 0.00
 *                         iva:
 *                           type: object
 *                           description: "Impuesto IVA (obligatorio)"
 *                           required:
 *                             - tariffCodeIva
 *                             - codeIva
 *                             - valueIva
 *                             - baseImponible
 *                           properties:
 *                             tariffCodeIva:
 *                               type: string
 *                               description: "Código de tarifa (4=15%, 2=12%, 0=0%)"
 *                               example: "string"
 *                             codeIva:
 *                               type: string
 *                               description: "Código del impuesto IVA"
 *                               example: "string"
 *                             valueIva:
 *                               type: number
 *                               description: "Valor del IVA calculado"
 *                               example: 0.00
 *                             baseImponible:
 *                               type: number
 *                               description: "Base imponible para IVA"
 *                               example: 0.00
 *                         ice:
 *                           type: object
 *                           description: "Impuesto ICE (opcional)"
 *                           properties:
 *                             tariffCodeIva:
 *                               type: string
 *                               example: "string"
 *                             codeIva:
 *                               type: string
 *                               example: "string"
 *                             valueIva:
 *                               type: number
 *                               example: 0.00
 *                             baseImponible:
 *                               type: number
 *                               example: 0.00
 *                         irbpnr:
 *                           type: object
 *                           description: "Impuesto IRBPNR (opcional)"
 *                           properties:
 *                             tariffCodeIva:
 *                               type: string
 *                               example: "string"
 *                             codeIva:
 *                               type: string
 *                               example: "string"
 *                             valueIva:
 *                               type: number
 *                               example: 0.00
 *                             baseImponible:
 *                               type: number
 *                               example: 0.00
 *                   paymentForms:
 *                     type: array
 *                     items:
 *                       type: object
 *                       required:
 *                         - type
 *                         - total
 *                         - timeUnit
 *                         - plazo
 *                       properties:
 *                         type:
 *                           type: string
 *                           description: "Código del método de pago (01=Efectivo, 19=Tarjeta, etc.)"
 *                           example: "string (2 dígitos)"
 *                         total:
 *                           type: number
 *                           example: 0.00
 *                         timeUnit:
 *                           type: string
 *                           example: "string"
 *                         plazo:
 *                           type: string
 *                           example: "string"
 *                   additionalAttributes:
 *                     type: array
 *                     items:
 *                       type: object
 *                       properties:
 *                         attribute:
 *                           type: string
 *                           example: "string"
 *                         value:
 *                           type: string
 *                           example: "string"
 *           examples:
 *             soloIVA:
 *               summary: Ejemplo con solo IVA
 *               value:
 *                 establishment_id: "uuid-del-establecimiento"
 *                 payload:
 *                   environmentType: "2"
 *                   sender:
 *                     identification: "1234567890001"
 *                     identificationType: "04"
 *                     socialReason: "NOMBRE EMPRESA S.A."
 *                     mainAddress: "Dirección de la empresa"
 *                     requiredAccounting: false
 *                   voucher:
 *                     keyAccess: "clave-de-acceso-49-digitos"
 *                     sequentialDocument: "000000001"
 *                     typeDocument: "01"
 *                     addressEstablishment: "Dirección del establecimiento"
 *                     pointCode: "001"
 *                     establishmentCode: "001"
 *                     propina: 0.00
 *                     totalSinImpuesto: 100.00
 *                     totalDiscount: 0.00
 *                     total: 115.00
 *                   customer:
 *                     identification: "1234567890"
 *                     identificationType: "05"
 *                     socialReason: "NOMBRE CLIENTE"
 *                     address: "Ciudad"
 *                   details:
 *                     - mainCode: "PROD001"
 *                       auxiliaryCode: ""
 *                       description: "Descripción del producto"
 *                       unitValue: 100.00
 *                       amount: 1.0
 *                       discount: 0.00
 *                       subtotal: 100.00
 *                       total: 115.00
 *                       iva:
 *                         tariffCodeIva: "4"
 *                         codeIva: "2"
 *                         valueIva: 15.00
 *                         baseImponible: 100.00
 *                   paymentForms:
 *                     - type: "01"
 *                       total: 115.00
 *                       timeUnit: "dias"
 *                       plazo: "0"
 *                   additionalAttributes:
 *                     - attribute: "Email"
 *                       value: "email@ejemplo.com"
 *             iceYIVA:
 *               summary: Ejemplo con ICE + IVA
 *               value:
 *                 establishment_id: "uuid-del-establecimiento"
 *                 payload:
 *                   environmentType: "2"
 *                   sender:
 *                     identification: "1234567890001"
 *                     identificationType: "04"
 *                     socialReason: "NOMBRE EMPRESA S.A."
 *                     mainAddress: "Dirección de la empresa"
 *                     requiredAccounting: false
 *                   voucher:
 *                     keyAccess: "clave-de-acceso-49-digitos"
 *                     sequentialDocument: "000000001"
 *                     typeDocument: "01"
 *                     addressEstablishment: "Dirección del establecimiento"
 *                     pointCode: "001"
 *                     establishmentCode: "001"
 *                     propina: 0.00
 *                     totalSinImpuesto: 100.00
 *                     totalDiscount: 0.00
 *                     total: 126.50
 *                   customer:
 *                     identification: "1234567890"
 *                     identificationType: "05"
 *                     socialReason: "NOMBRE CLIENTE"
 *                     address: "Ciudad"
 *                   details:
 *                     - mainCode: "PROD001"
 *                       auxiliaryCode: ""
 *                       description: "Producto con ICE (bebida alcohólica)"
 *                       unitValue: 100.00
 *                       amount: 1.0
 *                       discount: 0.00
 *                       subtotal: 100.00
 *                       total: 126.50
 *                       ice:
 *                         tariffCodeIva: "3051"
 *                         codeIva: "1"
 *                         valueIva: 10.00
 *                         baseImponible: 100.00
 *                       iva:
 *                         tariffCodeIva: "4"
 *                         codeIva: "2"
 *                         valueIva: 16.50
 *                         baseImponible: 110.00
 *                   paymentForms:
 *                     - type: "01"
 *                       total: 126.50
 *                       timeUnit: "dias"
 *                       plazo: "0"
 *                   additionalAttributes:
 *                     - attribute: "Email"
 *                       value: "email@ejemplo.com"
 *             todosLosImpuestos:
 *               summary: Ejemplo con ICE + IVA + IRBPNR
 *               value:
 *                 establishment_id: "uuid-del-establecimiento"
 *                 payload:
 *                   environmentType: "2"
 *                   sender:
 *                     identification: "1234567890001"
 *                     identificationType: "04"
 *                     socialReason: "NOMBRE EMPRESA S.A."
 *                     mainAddress: "Dirección de la empresa"
 *                     requiredAccounting: false
 *                   voucher:
 *                     keyAccess: "clave-de-acceso-49-digitos"
 *                     sequentialDocument: "000000001"
 *                     typeDocument: "01"
 *                     addressEstablishment: "Dirección del establecimiento"
 *                     pointCode: "001"
 *                     establishmentCode: "001"
 *                     propina: 0.00
 *                     totalSinImpuesto: 100.00
 *                     totalDiscount: 0.00
 *                     total: 128.50
 *                   customer:
 *                     identification: "1234567890"
 *                     identificationType: "05"
 *                     socialReason: "NOMBRE CLIENTE"
 *                     address: "Ciudad"
 *                   details:
 *                     - mainCode: "PROD001"
 *                       auxiliaryCode: ""
 *                       description: "Producto con todos los impuestos"
 *                       unitValue: 100.00
 *                       amount: 1.0
 *                       discount: 0.00
 *                       subtotal: 100.00
 *                       total: 128.50
 *                       ice:
 *                         tariffCodeIva: "3051"
 *                         codeIva: "1"
 *                         valueIva: 10.00
 *                         baseImponible: 100.00
 *                       iva:
 *                         tariffCodeIva: "4"
 *                         codeIva: "2"
 *                         valueIva: 16.50
 *                         baseImponible: 110.00
 *                       irbpnr:
 *                         tariffCodeIva: "3030"
 *                         codeIva: "3"
 *                         valueIva: 2.00
 *                         baseImponible: 100.00
 *                   paymentForms:
 *                     - type: "01"
 *                       total: 128.50
 *                       timeUnit: "dias"
 *                       plazo: "0"
 *                   additionalAttributes:
 *                     - attribute: "Email"
 *                       value: "email@ejemplo.com"
 *     responses:
 *       200:
 *         description: Factura creada y autorizada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 message:
 *                   type: string
 *                   example: "string"
 *                 status:
 *                   type: string
 *                   example: "string"
 *                 invoice_number:
 *                   type: string
 *                   example: "string (001-001-000000001)"
 *                 authorization_number:
 *                   type: string
 *                   example: "string (49 dígitos)"
 *                 authorization_date:
 *                   type: string
 *                   example: "string (ISO 8601)"
 *       400:
 *         description: Error de validación
 *       500:
 *         description: Error interno del servidor
 *   get:
 *     tags: [Invoices]
 *     summary: Listar facturas
 *     description: Obtiene lista de facturas con filtros opcionales por fecha
 *     parameters:
 *       - in: query
 *         name: fechaDesde
 *         schema:
 *           type: string
 *         example: "string (DD/MM/YYYY)"
 *       - in: query
 *         name: fechaHasta
 *         schema:
 *           type: string
 *         example: "string (DD/MM/YYYY)"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         example: 100
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *         example: 0
 *     responses:
 *       200:
 *         description: Lista de facturas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Invoice'
 */

/**
 * @swagger
 * /api/invoices/{accessKey}:
 *   get:
 *     tags: [Invoices]
 *     summary: Obtener factura por clave de acceso
 *     parameters:
 *       - in: path
 *         name: accessKey
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (49 dígitos)"
 *     responses:
 *       200:
 *         description: Factura encontrada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Invoice'
 */

/**
 * @swagger
 * /api/invoices/{accessKey}/xml:
 *   get:
 *     tags: [Invoices]
 *     summary: Descargar XML de factura
 *     description: Descarga el archivo XML firmado de la factura
 *     parameters:
 *       - in: path
 *         name: accessKey
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (49 dígitos)"
 *     responses:
 *       200:
 *         description: Archivo XML
 *         content:
 *           application/xml:
 *             schema:
 *               type: string
 */

/**
 * @swagger
 * /api/invoices/{accessKey}/pdf:
 *   get:
 *     tags: [Invoices]
 *     summary: Descargar PDF de factura
 *     description: Genera y descarga el PDF de la factura
 *     parameters:
 *       - in: path
 *         name: accessKey
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (49 dígitos)"
 *     responses:
 *       200:
 *         description: Archivo PDF
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */

/**
 * @swagger
 * /api/user-company/{identification}:
 *   get:
 *     tags: [User-Company]
 *     summary: Obtener información de compañía por identificación de usuario
 *     parameters:
 *       - in: path
 *         name: identification
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (10 o 13 dígitos)"
 *     responses:
 *       200:
 *         description: Información de compañía
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     establishment_id:
 *                       type: string
 *                       example: "string (UUID)"
 *                     environmentType:
 *                       type: string
 *                       example: "string"
 *                     identification:
 *                       type: string
 *                       example: "string"
 *                     identificationType:
 *                       type: string
 *                       example: "string"
 *                     socialReason:
 *                       type: string
 *                       example: "string"
 *                     mainAddress:
 *                       type: string
 *                       example: "string"
 *                     requiredAccounting:
 *                       type: boolean
 *                       example: false
 */

/**
 * @swagger
 * /api/user-company/{identification}/full:
 *   get:
 *     tags: [User-Company]
 *     summary: Obtener información completa de compañía
 *     parameters:
 *       - in: path
 *         name: identification
 *         required: true
 *         schema:
 *           type: string
 *         example: "string"
 *     responses:
 *       200:
 *         description: Información completa
 */

/**
 * @swagger
 * /api/user-company/{identification}/establishments:
 *   get:
 *     tags: [User-Company]
 *     summary: Listar establecimientos de usuario
 *     parameters:
 *       - in: path
 *         name: identification
 *         required: true
 *         schema:
 *           type: string
 *         example: "string"
 *     responses:
 *       200:
 *         description: Lista de establecimientos
 */

/**
 * @swagger
 * /api/customers/{companyId}/{identification}:
 *   get:
 *     tags: [Customers]
 *     summary: Obtener cliente por compañía e identificación
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *       - in: path
 *         name: identification
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (10 o 13 dígitos)"
 *     responses:
 *       200:
 *         description: Cliente encontrado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Customer'
 */

/**
 * @swagger
 * /api/customers/company/{companyId}:
 *   get:
 *     tags: [Customers]
 *     summary: Listar clientes por compañía
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: Lista de clientes
 */

/**
 * @swagger
 * /api/customers/search/{identification}:
 *   get:
 *     tags: [Customers]
 *     summary: Buscar cliente por identificación
 *     parameters:
 *       - in: path
 *         name: identification
 *         required: true
 *         schema:
 *           type: string
 *         example: "string"
 *     responses:
 *       200:
 *         description: Clientes encontrados
 */

/**
 * @swagger
 * /api/customers/{id}:
 *   get:
 *     tags: [Customers]
 *     summary: Obtener cliente por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Cliente encontrado
 */

/**
 * @swagger
 * /api/products/{companyId}/{mainCode}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener producto por compañía y código
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *       - in: path
 *         name: mainCode
 *         required: true
 *         schema:
 *           type: string
 *         example: "string"
 *     responses:
 *       200:
 *         description: Producto encontrado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Product'
 */

/**
 * @swagger
 * /api/products/company/{companyId}:
 *   get:
 *     tags: [Products]
 *     summary: Listar productos por compañía
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: Lista de productos con impuestos
 */

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener producto por ID (incluye impuestos)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Producto con impuestos
 */

/**
 * @swagger
 * /api/payment-methods:
 *   get:
 *     tags: [Payment Methods]
 *     summary: Listar todos los métodos de pago
 *     description: Obtiene el catálogo completo de métodos de pago del SRI
 *     responses:
 *       200:
 *         description: Lista de métodos de pago
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                   example: "string"
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PaymentMethod'
 */

/**
 * @swagger
 * /api/payment-methods/{code}:
 *   get:
 *     tags: [Payment Methods]
 *     summary: Obtener método de pago por código
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (2 dígitos)"
 *     responses:
 *       200:
 *         description: Método de pago encontrado
 */

/**
 * @swagger
 * /api/payment-methods/id/{id}:
 *   get:
 *     tags: [Payment Methods]
 *     summary: Obtener método de pago por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Método de pago encontrado
 */

/**
 * @swagger
 * /api/document-types:
 *   get:
 *     tags: [Document Types]
 *     summary: Listar todos los tipos de documentos
 *     description: Obtiene el catálogo de tipos de documentos del SRI
 *     responses:
 *       200:
 *         description: Lista de tipos de documentos
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 code:
 *                   type: string
 *                   example: "200"
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DocumentType'
 */

/**
 * @swagger
 * /api/document-types/{code}:
 *   get:
 *     tags: [Document Types]
 *     summary: Obtener tipo de documento por código
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         example: "string (2 dígitos)"
 *     responses:
 *       200:
 *         description: Tipo de documento encontrado
 */

/**
 * @swagger
 * /api/establishments/{companyId}:
 *   get:
 *     tags: [Establishments]
 *     summary: Listar establecimientos por compañía
 *     parameters:
 *       - in: path
 *         name: companyId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Lista de establecimientos
 */

/**
 * @swagger
 * /api/establishments/single/{id}:
 *   get:
 *     tags: [Establishments]
 *     summary: Obtener establishment por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Establishment encontrado
 */

/**
 * @swagger
 * /api/establishments/{id}:
 *   put:
 *     tags: [Establishments]
 *     summary: Actualizar establishment
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "string"
 *               address:
 *                 type: string
 *                 example: "string"
 *     responses:
 *       200:
 *         description: Establishment actualizado
 */

/**
 * @swagger
 * /api/establishments/{id}/logo:
 *   post:
 *     tags: [Establishments]
 *     summary: Subir logo (archivo)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Logo actualizado
 *   delete:
 *     tags: [Establishments]
 *     summary: Eliminar logo
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Logo eliminado
 */

/**
 * @swagger
 * /api/establishments/{id}/logo-base64:
 *   post:
 *     tags: [Establishments]
 *     summary: Subir logo (Base64)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               logo_base64:
 *                 type: string
 *                 example: "string (Base64)"
 *     responses:
 *       200:
 *         description: Logo actualizado
 */

/**
 * @swagger
 * /api/certificates/upload:
 *   post:
 *     tags: [Certificates]
 *     summary: Subir certificado .p12 (multipart)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - company_id
 *               - certificate
 *               - password
 *             properties:
 *               company_id:
 *                 type: string
 *                 format: uuid
 *                 example: "string (UUID)"
 *               certificate:
 *                 type: string
 *                 format: binary
 *               password:
 *                 type: string
 *                 example: "string"
 *               description:
 *                 type: string
 *                 example: "string (opcional)"
 *     responses:
 *       201:
 *         description: Certificado subido exitosamente
 */

/**
 * @swagger
 * /api/certificates/upload-json:
 *   post:
 *     tags: [Certificates]
 *     summary: Subir certificado (Base64 JSON)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               company_id:
 *                 type: string
 *                 example: "string (UUID)"
 *               certificate_base64:
 *                 type: string
 *                 example: "string (Base64)"
 *               password:
 *                 type: string
 *                 example: "string"
 *     responses:
 *       201:
 *         description: Certificado subido
 */

/**
 * @swagger
 * /api/certificates:
 *   get:
 *     tags: [Certificates]
 *     summary: Listar certificados
 *     parameters:
 *       - in: query
 *         name: company_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Lista de certificados
 */

/**
 * @swagger
 * /api/certificates/{id}:
 *   delete:
 *     tags: [Certificates]
 *     summary: Eliminar certificado
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         example: "string (UUID)"
 *     responses:
 *       200:
 *         description: Certificado eliminado
 */

export {};