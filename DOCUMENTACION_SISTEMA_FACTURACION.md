# 📋 DOCUMENTACIÓN COMPLETA DEL SISTEMA DE FACTURACIÓN ELECTRÓNICA ECUADOR

## 📖 Índice
1. [Descripción General](#descripción-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Tecnologías Utilizadas](#tecnologías-utilizadas)
4. [Estructura del Proyecto](#estructura-del-proyecto)
5. [Base de Datos](#base-de-datos)
6. [APIs y Endpoints](#apis-y-endpoints)
7. [Configuración](#configuración)
8. [Despliegue](#despliegue)
9. [Reglas de Negocio SRI](#reglas-de-negocio-sri)
10. [Guía de Uso](#guía-de-uso)

---

## 🎯 Descripción General

Sistema completo de facturación electrónica para Ecuador que cumple con las normativas del SRI (Servicio de Rentas Internas). El sistema permite crear, firmar, enviar y autorizar comprobantes electrónicos (facturas, notas de crédito, notas de débito) siguiendo las especificaciones técnicas del SRI.

### ✨ Características Principales
- ✅ **Facturación Electrónica Completa**: Creación, firma y envío al SRI
- ✅ **Cumplimiento SRI**: Normativas técnicas ecuatorianas
- ✅ **Multi-tenant**: Soporte para múltiples empresas
- ✅ **Gestión Completa**: Productos, clientes, impuestos, establecimientos
- ✅ **Documentos PDF**: Generación automática de RIDE
- ✅ **Notificaciones**: Envío de emails con documentos adjuntos
- ✅ **API REST**: Endpoints completos para integración
- ✅ **Swagger**: Documentación interactiva de APIs

---

## 🏗️ Arquitectura del Sistema

### Patrón Arquitectónico
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   Base de       │
│   (Cliente)     │◄──►│   (Express.js)  │◄──►│   Datos         │
│                 │    │                 │    │   (PostgreSQL)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   Servicios     │
                       │   Externos      │
                       │   (SRI, Email)  │
                       └─────────────────┘
```

### Capas del Sistema
1. **Controladores**: Manejo de peticiones HTTP
2. **Servicios**: Lógica de negocio
3. **Repositorios**: Acceso a datos
4. **Utilidades**: Funciones auxiliares
5. **Configuración**: Variables de entorno

---

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js**: Runtime de JavaScript
- **Express.js**: Framework web
- **TypeScript**: Lenguaje tipado
- **Prisma**: ORM para base de datos
- **PostgreSQL**: Base de datos relacional

### Servicios Externos
- **SRI Web Services**: SOAP para autorización
- **Java JAR**: Firma digital de XML
- **Puppeteer**: Generación de PDFs
- **Nodemailer**: Envío de emails
- **Mailjet**: Servicio de email en producción

### Herramientas de Desarrollo
- **Swagger**: Documentación de API
- **Docker**: Containerización
- **Render**: Plataforma de despliegue

---

## 📁 Estructura del Proyecto

```
facturacionelectronica3.0/
├── src/                          # Código fuente principal
│   ├── app/                      # Configuración de la aplicación
│   │   └── index.ts             # Punto de entrada del servidor
│   ├── controllers/              # Controladores de rutas
│   │   ├── invoiceController.ts  # Gestión de facturas
│   │   ├── companyController.ts  # Gestión de empresas
│   │   ├── productController.ts  # Gestión de productos
│   │   └── ...                   # Otros controladores
│   ├── services/                 # Lógica de negocio
│   │   ├── invoiceProcessingService.ts  # Procesamiento de facturas
│   │   ├── xmlGeneratorService.ts       # Generación de XML
│   │   ├── pdfGeneratorService.ts      # Generación de PDF
│   │   └── emailService.ts             # Envío de emails
│   ├── utils/                     # Utilidades
│   │   ├── passwordEncryption.ts  # Encriptación de contraseñas
│   │   ├── sriRetryHelper.ts     # Reintentos para SRI
│   │   └── utils.ts              # Funciones auxiliares
│   ├── types/                     # Definiciones de tipos
│   └── config/                    # Configuraciones
├── prisma/                        # Esquema de base de datos
│   ├── schema.prisma             # Definición del esquema
│   ├── migrations/               # Migraciones de BD
│   └── seed.ts                   # Datos iniciales
├── dist/                         # Código compilado
├── temp/                         # Archivos temporales
├── config.env                    # Variables de entorno
├── package.json                   # Dependencias del proyecto
├── Dockerfile                    # Configuración Docker
└── render.yaml                   # Configuración Render
```

---

## 🗄️ Base de Datos

### Modelos Principales

#### 🏢 **Company** (Empresa)
```sql
- id_company: UUID (PK)
- ruc: String (único)
- business_name: String
- commercial_name: String
- legal_representative: String
- matrix_address: String
- city_id: UUID (FK)
- environment_id: UUID (FK)
- identification_type_id: UUID (FK)
- is_active: Boolean
```

#### 🏪 **Establishment** (Establecimiento)
```sql
- id_establishment: UUID (PK)
- company_id: UUID (FK)
- establishment_number: String (3 dígitos)
- name: String
- address: String
- regime: String
- phone_number: String
- email: String
- logo_url: String
- is_active: Boolean
```

#### 📍 **EmissionPoint** (Punto de Emisión)
```sql
- id_emission_point: UUID (PK)
- establishment_id: UUID (FK)
- emission_number: String (3 dígitos)
- name: String
- initial_serial: String (9 dígitos)
- current_serial: String (9 dígitos)
- is_active: Boolean
```

#### 📄 **Invoice** (Factura)
```sql
- id_invoice: UUID (PK)
- company_id: UUID (FK)
- establishment_id: UUID (FK)
- emission_point_id: UUID (FK)
- document_type_id: UUID (FK)
- sequential_document: String
- key_access: String (único)
- total: Decimal
- status: String (PENDING, AUTHORIZED, REJECTED)
- xml_content: Text
- pdf_content: Bytea
```

#### 👤 **User** (Usuario)
```sql
- id_user: UUID (PK)
- company_id: UUID (FK)
- role_id: UUID (FK)
- full_name: String
- email: String (único)
- password_hash: String
- identification: String
- phone_number: String
- is_active: Boolean
```

#### 🛍️ **Product** (Producto)
```sql
- id_product: UUID (PK)
- company_id: UUID (FK)
- product_category_id: UUID (FK)
- main_code: String
- name: String
- description: String
- unit_price: Decimal
- is_active: Boolean
```

### Relaciones Clave
- **Company** → **Establishment** (1:N)
- **Establishment** → **EmissionPoint** (1:N)
- **Company** → **Invoice** (1:N)
- **EmissionPoint** → **Invoice** (1:N)
- **Company** → **User** (1:N)
- **Company** → **Product** (1:N)

---

## 🔌 APIs y Endpoints

### 📊 **Endpoints Principales**

#### 🏢 **Gestión de Empresas**
```
GET    /api/company-management           # Listar empresas (paginado)
GET    /api/company-management/:id       # Obtener empresa por ID
DELETE /api/company-management/:id       # Eliminar empresa
POST   /api/companies                    # Crear empresa con usuario
PUT    /api/companies/:id                # Actualizar empresa
GET    /api/companies/:id                # Obtener empresa por ID
GET    /api/companies/ruc/:ruc           # Obtener empresa por RUC
```

#### 🏪 **Establecimientos y Puntos de Emisión**
```
POST   /api/establishments-emission      # Crear establecimiento con punto de emisión
PUT    /api/emission-points/:id         # Actualizar punto de emisión
DELETE /api/emission-points/:id         # Eliminar punto de emisión
DELETE /api/establishments/:id           # Eliminar establecimiento
GET    /api/establishments/:id/emission-points  # Obtener puntos de emisión
```

#### 👤 **Gestión de Usuarios**
```
GET    /api/users                        # Listar usuarios (paginado)
GET    /api/users/:id                    # Obtener usuario por ID
PUT    /api/users/:id                    # Actualizar usuario
DELETE /api/users/:id                    # Eliminar usuario
```

#### 🛍️ **Gestión de Productos**
```
POST   /api/products                     # Crear producto
PUT    /api/products/:id                # Actualizar producto
GET    /api/products/:companyId/:mainCode # Obtener producto por código
GET    /api/products/company/:companyId  # Obtener productos por empresa
GET    /api/products/:id                 # Obtener producto por ID
```

#### 👥 **Gestión de Clientes**
```
POST   /api/customers                    # Crear cliente
PUT    /api/customers/:id               # Actualizar cliente
GET    /api/customers/:id               # Obtener cliente por ID
GET    /api/customers/company/:companyId # Obtener clientes por empresa
GET    /api/customers/:companyId/:identification # Obtener cliente por identificación
GET    /api/customers/search/:identification # Buscar cliente por identificación
```

#### 📄 **Gestión de Facturas**
```
POST   /api/invoices                     # Crear factura
GET    /api/invoices                     # Listar facturas (paginado)
GET    /api/invoices/:accessKey          # Obtener factura por clave de acceso
GET    /api/invoices/:id/pdf             # Obtener PDF de factura
```

#### 🏷️ **Categorías de Productos**
```
POST   /api/product-categories           # Crear categoría
GET    /api/product-categories           # Listar categorías
GET    /api/product-categories/:id       # Obtener categoría por ID
PUT    /api/product-categories/:id       # Actualizar categoría
DELETE /api/product-categories/:id       # Eliminar categoría
```

#### 💰 **Métodos de Pago**
```
POST   /api/payment-methods               # Crear método de pago
GET    /api/payment-methods               # Listar métodos de pago
GET    /api/payment-methods/:id           # Obtener método de pago por ID
PUT    /api/payment-methods/:id           # Actualizar método de pago
DELETE /api/payment-methods/:id           # Eliminar método de pago
```

#### 🏛️ **Configuración del Sistema**
```
# Ambientes
GET    /api/environments                 # Listar ambientes
POST   /api/environments                 # Crear ambiente
PUT    /api/environments/:id             # Actualizar ambiente
DELETE /api/environments/:id             # Eliminar ambiente

# Tipos de Identificación
GET    /api/identification-types        # Listar tipos de identificación
POST   /api/identification-types        # Crear tipo de identificación
PUT    /api/identification-types/:id     # Actualizar tipo de identificación
DELETE /api/identification-types/:id     # Eliminar tipo de identificación

# Ciudades
GET    /api/cities                       # Listar ciudades
GET    /api/cities/:id                   # Obtener ciudad por ID

# Roles
GET    /api/roles                        # Listar roles activos
GET    /api/roles/:id                    # Obtener rol por ID
POST   /api/roles                        # Crear rol
PUT    /api/roles/:id                    # Actualizar rol
DELETE /api/roles/:id                    # Eliminar rol (soft delete)
```

#### 🧮 **Calculadora de Impuestos**
```
POST   /api/tax-calculator                # Calcular impuestos
POST   /api/tax-calculator/tip            # Calcular propina
```

#### 📊 **Tipos de Impuestos**
```
# Tasas de Impuestos
GET    /api/tax-rates                    # Listar tasas de impuestos
POST   /api/tax-rates                    # Crear tasa de impuesto
PUT    /api/tax-rates/:id                # Actualizar tasa de impuesto
DELETE /api/tax-rates/:id                # Eliminar tasa de impuesto

# Tipos de Impuestos
GET    /api/tax-types                    # Listar tipos de impuestos
POST   /api/tax-types                    # Crear tipo de impuesto
PUT    /api/tax-types/:id                # Actualizar tipo de impuesto
DELETE /api/tax-types/:id                # Eliminar tipo de impuesto

# Tipos de Contribuyentes
GET    /api/tax-payer-types              # Listar tipos de contribuyentes
POST   /api/tax-payer-types              # Crear tipo de contribuyente
PUT    /api/tax-payer-types/:id          # Actualizar tipo de contribuyente
DELETE /api/tax-payer-types/:id          # Eliminar tipo de contribuyente
```

### 🔐 **Autenticación JWT Completa**

#### Arquitectura de Autenticación
- **Utilidades**: `src/utils/authUtils.ts` - Funciones de hash, verificación y tokens
- **Servicio**: `src/services/authService.ts` - Lógica de negocio de autenticación
- **Middleware**: `src/middleware/authMiddleware.ts` - Protección de rutas
- **Controlador**: `src/controllers/authController.ts` - Endpoints de autenticación

#### Endpoints de Autenticación

##### Obtener Token de Acceso
```json
POST /api/auth/token
{
  "email": "usuario@empresa.com",
  "password": "identificacion_del_usuario"
}
```

**Respuesta exitosa:**
```json
{
  "code": "200",
  "success": true,
  "message": "Autenticación exitosa",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id_user": "uuid-del-usuario",
      "full_name": "Nombre Completo",
      "email": "usuario@empresa.com",
      "company_id": "uuid-de-la-empresa",
      "role_id": "uuid-del-rol",
      "identification": "1234567890",
      "is_active": true
    }
  }
}
```

##### Obtener Información del Usuario
```json
GET /api/auth/me
Authorization: Bearer <token>
```

##### Cambiar Contraseña
```json
POST /api/auth/change-password
Authorization: Bearer <token>
{
  "currentPassword": "contraseña_actual",
  "newPassword": "nueva_contraseña"
}
```

#### Características de Seguridad
- ✅ **Hash seguro**: bcrypt con 12 rounds de salt
- ✅ **Tokens JWT**: Firmados con secret y expiración configurable
- ✅ **Validación**: Email, contraseña y formato de datos
- ✅ **Verificación**: Usuario activo en cada request
- ✅ **Contraseña temporal**: Basada en identificación del usuario

### 📋 **Ejemplos de Uso**

#### Crear una Empresa con Usuario
```json
POST /api/companies
{
  "ruc": "1719329136001",
  "business_name": "EMPRESA EJEMPLO S.A.",
  "commercial_name": "Empresa Ejemplo",
  "legal_representative": "Juan Pérez",
  "matrix_address": "Av. Principal 123, Quito",
  "city_id": "uuid-de-ciudad",
  "environment_id": "uuid-de-ambiente",
  "identification_type_id": "uuid-de-tipo-identificacion",
  "phone_number": "022333444",
  "email": "contacto@empresa.com",
  "role_id": "uuid-de-rol",
  "user_identification": "1719329136",
  "user_full_name": "Juan Pérez",
  "user_email": "juan@empresa.com",
  "user_password": "password123"
}
```

**Nota importante:** Al crear una empresa, el sistema automáticamente:
- Crea un usuario con `email` y `identification` proporcionados
- Genera un `password_hash` seguro usando bcrypt con la `identification` como contraseña inicial
- El usuario puede hacer login usando su `email` y su `identification` como contraseña
- El sistema valida que el usuario esté activo en cada request autenticado

#### Rutas Públicas (sin token)
- `GET /health` - Health check
- `GET /api-docs` - Documentación Swagger
- `GET /api-docs.json` - Swagger JSON
- `POST /api/auth/token` - Obtener token

#### Rutas Protegidas (requieren token)
Todas las demás rutas requieren el header `Authorization: Bearer <token>`

#### Crear Establecimiento con Punto de Emisión
```json
POST /api/establishments-emission
{
  "company_id": "uuid-de-empresa",
  "establishment_code": "001",
  "establishment_name": "Establecimiento Principal",
  "establishment_address": "Av. Principal 123, Quito",
  "establishment_regime": "RÉGIMEN GENERAL",
  "establishment_phone_number": "022333444",
  "establishment_email": "principal@empresa.com",
  "emission_code": "001",
  "emission_name": "Punto de Emisión Principal",
  "initial_serial": "000000001",
  "current_serial": "000000001"
}
```

#### Crear una Factura
```json
POST /api/invoices
{
  "company_id": "uuid-de-empresa",
  "establishment_id": "uuid-de-establecimiento",
  "emission_point_id": "uuid-de-punto-emision",
  "document_type_id": "uuid-de-tipo-documento",
  "customer_identification": "1714616123",
  "customer_name": "Cliente Ejemplo",
  "customer_email": "cliente@email.com",
  "customer_address": "Av. Cliente 456",
  "items": [
    {
      "product_id": "uuid-de-producto",
      "quantity": 2,
      "unit_price": 10.00,
      "discount": 0,
      "taxes": [
        {
          "tax_type_id": "uuid-de-tipo-impuesto",
          "tax_rate_id": "uuid-de-tasa-impuesto",
          "base_amount": 20.00,
          "tax_amount": 2.40
        }
      ]
    }
  ],
  "payment_methods": [
    {
      "payment_method_id": "uuid-de-metodo-pago",
      "amount": 22.40
    }
  ]
}
```

---

## ⚙️ Configuración

### Variables de Entorno (`config.env`)

#### Base de Datos
```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/facturacion_electronica"
```

#### Servidor
```env
PORT=3000
NODE_ENV=development
```

#### SRI (Servicio de Rentas Internas)
```env
SRI_RECEPCION_URL=https://cel.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl
SRI_AUTORIZACION_URL=https://cel.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl
```

#### Email
```env
MAILJET_API_KEY=tu_api_key
MAILJET_SECRET_KEY=tu_secret_key
EMAIL_FROM=tu_email@dominio.com
EMAIL_FROM_NAME=Tu Nombre
```


### Configuración de Swagger
- **URL**: `http://localhost:3000/api-docs`
- **Archivo de configuración**: `src/config/swagger.ts`
- **Rutas documentadas**: Todas las APIs principales

#### Autenticación JWT
- **JWT_SECRET**: Clave secreta para firmar tokens (cambiar en producción)
- **JWT_EXPIRES_IN**: Tiempo de expiración del token

**Valores disponibles para JWT_EXPIRES_IN:**
- `15m` - 15 minutos (alta seguridad)
- `1h` - 1 hora (seguridad media)
- `8h` - 8 horas (desarrollo, default)
- `24h` - 24 horas (aplicaciones internas)
- `7d` - 7 días (aplicaciones móviles)

**Ejemplo de configuración:**
```env
JWT_SECRET=mi-clave-secreta-super-segura-cambiar-en-produccion
JWT_EXPIRES_IN=8h
```

---

## 🚀 Despliegue

### Desarrollo Local
```bash
# Instalar dependencias
npm install

# Configurar base de datos
npx prisma migrate dev

# Poblar datos iniciales
npx prisma db seed

# Iniciar servidor
npm run dev
```

### Producción (Render)
```bash
# Build Command
npm run build

# Start Command
npm start
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 📋 Reglas de Negocio SRI

### Numeración de Comprobantes
- **Formato**: `ESTABLECIMIENTO-PUNTOEMISION-SECUENCIAL`
- **Ejemplo**: `001-001-000000123`
- **Establecimiento**: 3 dígitos (001, 002, 003...)
- **Punto de Emisión**: 3 dígitos (001, 002, 003...)
- **Secuencial**: 9 dígitos (000000001, 000000002...)

### Jerarquía de Datos
```
Empresa (RUC)
├── Establecimiento 001
│   ├── Punto de Emisión 001
│   ├── Punto de Emisión 002
│   └── ...
├── Establecimiento 002
│   ├── Punto de Emisión 001
│   └── ...
└── ...
```

### Validaciones Obligatorias
- ✅ **Códigos únicos**: Establecimiento por empresa, punto de emisión por establecimiento
- ✅ **Formato de códigos**: Exactamente 3 dígitos numéricos
- ✅ **Seriales**: Exactamente 9 dígitos numéricos
- ✅ **Consistencia**: `current_serial >= initial_serial`
- ✅ **Integridad**: No eliminar si hay facturas asociadas

### Tipos de Documentos SRI
- **01**: Factura
- **04**: Nota de Crédito
- **05**: Nota de Débito
- **06**: Guía de Remisión
- **07**: Comprobante de Retención

### Impuestos Soportados
- **IVA**: 12% (Impuesto al Valor Agregado)
- **ICE**: Impuesto a los Consumos Especiales
- **IRBPNR**: Impuesto a la Renta de Personas Naturales Residentes

---

## 📖 Guía de Uso

### 1. Configuración Inicial

#### Paso 1: Crear Empresa
```bash
POST /api/companies
# Crear empresa con usuario administrador
```

#### Paso 2: Configurar Establecimiento
```bash
POST /api/establishments-emission
# Crear establecimiento con punto de emisión
```

#### Paso 3: Subir Certificado Digital
```bash
POST /api/certificates/upload
# Subir certificado .p12 del SRI
```

### 2. Gestión de Productos

#### Crear Categoría
```bash
POST /api/product-categories
{
  "company_id": "uuid",
  "name": "Electrónicos",
  "description": "Productos electrónicos"
}
```

#### Crear Producto
```bash
POST /api/products
{
  "company_id": "uuid",
  "product_category_id": "uuid",
  "main_code": "PROD001",
  "name": "Laptop Dell",
  "description": "Laptop Dell Inspiron",
  "unit_price": 800.00,
  "taxes": [
    {
      "tax_type_id": "uuid-iva",
      "tax_rate_id": "uuid-iva-12"
    }
  ]
}
```

### 3. Gestión de Clientes

#### Crear Cliente
```bash
POST /api/customers
{
  "company_id": "uuid",
  "identification": "1714616123",
  "name": "Juan Pérez",
  "email": "juan@email.com",
  "address": "Av. Cliente 123",
  "phone_number": "0987654321"
}
```

### 4. Creación de Facturas

#### Proceso Completo
1. **Crear factura**: `POST /api/invoices`
2. **Generar XML**: Automático
3. **Firmar XML**: Con certificado digital
4. **Enviar al SRI**: Recepción y autorización
5. **Generar PDF**: RIDE automático
6. **Enviar email**: Con documentos adjuntos

#### Ejemplo de Factura Completa
```json
POST /api/invoices
{
  "company_id": "uuid-empresa",
  "establishment_id": "uuid-establecimiento",
  "emission_point_id": "uuid-punto-emision",
  "document_type_id": "uuid-factura",
  "customer_identification": "1714616123",
  "customer_name": "Juan Pérez",
  "customer_email": "juan@email.com",
  "customer_address": "Av. Cliente 123",
  "items": [
    {
      "product_id": "uuid-producto",
      "quantity": 1,
      "unit_price": 100.00,
      "discount": 0,
      "taxes": [
        {
          "tax_type_id": "uuid-iva",
          "tax_rate_id": "uuid-iva-12",
          "base_amount": 100.00,
          "tax_amount": 12.00
        }
      ]
    }
  ],
  "payment_methods": [
    {
      "payment_method_id": "uuid-efectivo",
      "amount": 112.00
    }
  ]
}
```

### 5. Consultas y Reportes

#### Listar Facturas
```bash
GET /api/invoices?company_id=uuid&page=1&limit=10
```

#### Obtener Factura por Clave de Acceso
```bash
GET /api/invoices/2710202501171932913600110010010000000012345678901
```

#### Descargar PDF
```bash
GET /api/invoices/uuid/pdf
```

---

## 🔧 Mantenimiento

### Backup de Base de Datos
```bash
pg_dump -h localhost -U usuario -d facturacion_electronica > backup.sql
```

### Logs del Sistema
- **Ubicación**: Console logs
- **Nivel**: INFO, WARN, ERROR
- **Rotación**: Manual

### Monitoreo
- **Health Check**: `GET /api/health`
- **Swagger**: `GET /api-docs`
- **Métricas**: Logs de aplicación

---

## 🆘 Solución de Problemas

### Errores Comunes

#### Error de Conexión SRI
```
Error: ECONNRESET
Solución: Verificar conectividad y reintentar
```

#### Error de Certificado
```
Error: Invalid certificate
Solución: Verificar formato .p12 y contraseña
```

#### Error de Numeración
```
Error: Sequential already exists
Solución: Verificar secuenciales únicos
```

### Logs de Debug
```bash
# Activar logs detallados
NODE_ENV=development npm run dev
```

---

## 📞 Soporte

### Documentación Técnica
- **Swagger UI**: `http://localhost:3000/api-docs`
- **Esquema BD**: `prisma/schema.prisma`
- **Tipos TS**: `src/types/`

### Contacto
- **Desarrollador**: Sistema de Facturación Electrónica Ecuador
- **Versión**: 3.0
- **Última actualización**: Octubre 2025

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE.txt` para más detalles.

---

*Documentación generada automáticamente - Sistema de Facturación Electrónica Ecuador v3.0*