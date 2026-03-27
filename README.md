# 📄 **Sistema de Facturación Electrónica - Ecuador SRI**

Sistema completo de facturación electrónica que cumple con los estándares del Servicio de Rentas Internas (SRI) de Ecuador.

---

## 🚀 **INICIO RÁPIDO**

### **1️⃣ Instalación:**
```bash
npm install
```

### **2️⃣ Configurar Base de Datos:**
```bash
# Generar cliente Prisma
npm run db:generate

# Ejecutar migraciones
npm run db:migrate

# Poblar con datos iniciales
npm run db:seed
```

### **3️⃣ Iniciar Servidor:**
```bash
# Modo desarrollo
npm run dev

# Modo producción
npm run build
npm start
```

---

## 🛠️ **STACK TECNOLÓGICO**

- **Lenguaje:** TypeScript/Node.js
- **Framework:** Express.js
- **ORM:** Prisma
- **Base de Datos:** PostgreSQL
- **Firma Digital:** Java (XAdES-BES)
- **Generación PDF:** Puppeteer + Handlebars
- **Comunicación SRI:** SOAP

---

## 📡 **ENDPOINTS DISPONIBLES**

### **🏥 Health Check:**
```
GET  /health
```

### **🔑 Clave de Acceso:**
```
POST /api/access-key
```

### **🧮 Calculadora de Impuestos:** ⭐ **NUEVO**
```
POST /api/tax-calculator/calculate           - Calcular un producto
POST /api/tax-calculator/calculate-multiple  - Calcular múltiples productos
```

### **📄 Facturas:**
```
POST /api/invoices                    - Crear y autorizar factura
GET  /api/invoices                    - Listar facturas
GET  /api/invoices/:accessKey         - Obtener factura
GET  /api/invoices/:accessKey/xml     - Descargar XML
GET  /api/invoices/:accessKey/pdf     - Descargar PDF
```

### **👤 User-Company:**
```
GET  /api/user-company/:identification              - Info básica
GET  /api/user-company/:identification/full         - Info completa
GET  /api/user-company/:identification/establishments
```

### **👥 Customers:**
```
GET  /api/customers/:companyId/:identification      - Obtener cliente
GET  /api/customers/company/:companyId              - Listar por compañía
GET  /api/customers/search/:identification          - Buscar por ID
GET  /api/customers/:id                             - Obtener por UUID
```

### **📦 Products:**
```
GET  /api/products/:companyId/:mainCode             - Obtener producto
GET  /api/products/company/:companyId               - Listar por compañía
GET  /api/products/:id                              - Obtener por UUID (incluye impuestos)
```

### **💳 Payment Methods:**
```
GET  /api/payment-methods                           - Listar métodos
GET  /api/payment-methods/:code                     - Obtener por código
GET  /api/payment-methods/id/:id                    - Obtener por UUID
```

### **📋 Document Types:**
```
GET  /api/document-types                            - Listar tipos
GET  /api/document-types/:code                      - Obtener por código
```

### **🏢 Establishments:**
```
GET  /api/establishments/:companyId                 - Listar por compañía
GET  /api/establishments/single/:id                 - Obtener establishment
PUT  /api/establishments/:id                        - Actualizar
POST /api/establishments/:id/logo                   - Subir logo (archivo)
POST /api/establishments/:id/logo-base64            - Subir logo (Base64)
DELETE /api/establishments/:id/logo                 - Eliminar logo
```

### **🔐 Certificates:**
```
POST /api/certificates/upload                       - Subir .p12 (multipart)
POST /api/certificates/upload-json                  - Subir base64 (JSON)
GET  /api/certificates?company_id=xxx               - Listar
DELETE /api/certificates/:id                        - Eliminar
```

---

## 📝 **EJEMPLO DE FACTURA**

```json
{
  "establishment_id": "uuid-del-establecimiento",
  "payload": {
    "environmentType": "2",
    "sender": {
      "identification": "1719329136001",
      "identificationType": "04",
      "socialReason": "MI EMPRESA S.A.",
      "mainAddress": "Av. Principal #123",
      "requiredAccounting": false
    },
    "voucher": {
      "keyAccess": "clave-de-acceso-49-digitos",
      "sequentialDocument": "000000001",
      "typeDocument": "01",
      "addressEstablishment": "Av. Principal #123",
      "pointCode": "001",
      "establishmentCode": "001",
      "propina": 0,
      "totalSinImpuesto": 100,
      "totalDiscount": 0,
      "total": 115
    },
    "customer": {
      "identification": "1234567890",
      "identificationType": "05",
      "socialReason": "CLIENTE DEMO",
      "address": "Quito"
    },
    "details": [
      {
        "mainCode": "PROD001",
        "auxiliaryCode": "",
        "description": "Producto de prueba",
        "unitValue": 100,
        "amount": 1,
        "discount": 0,
        "subtotal": 100,
        "total": 115,
        "iva": {
          "tariffCodeIva": "4",
          "codeIva": "2",
          "valueIva": 15,
          "baseImponible": 100
        }
      }
    ],
    "paymentForms": [
      {
        "type": "01",
        "total": 115,
        "timeUnit": "dias",
        "plazo": "0"
      }
    ],
    "additionalAttributes": [
      {
        "attribute": "Email",
        "value": "cliente@ejemplo.com"
      }
    ]
  }
}
```

---

## 🗄️ **SCRIPTS DISPONIBLES**

### **Base de Datos:**
```bash
npm run db:generate    # Generar cliente Prisma
npm run db:migrate     # Ejecutar migraciones
npm run db:seed        # Poblar datos iniciales
npm run db:reset       # Resetear base de datos
```

### **Servidor:**
```bash
npm run dev            # Desarrollo (hot reload)
npm run build          # Compilar TypeScript
npm start              # Producción
```

### **Gestión:**
```bash
npm run users:list              # Listar usuarios
npm run users:update-admin      # Actualizar admin
npm run payment:view            # Ver métodos de pago
npm run test:products           # Ver productos
npm run test:customers          # Ver clientes
npm run test:document-types     # Ver tipos de documentos
```

### **Utilidades:**
```bash
npm run invoice:delete -- <clave_acceso>   # Eliminar factura
npm run cert:upload                        # Subir certificado
npm run check                              # Verificar setup
```

---

## 🔧 **VARIABLES DE ENTORNO**

Crea un archivo `config.env` con:

```env
# Base de Datos
DATABASE_URL=postgresql://user:password@localhost:5432/facturacion_electronica

# Servidor
PORT=3000
NODE_ENV=development

# Seguridad (32 caracteres exactos)
ENCRYPTION_KEY=12345678901234567890123456789012
```

---

## 📊 **ESTRUCTURA DEL PROYECTO**

```
📦 facturacionelectronica3.0/
├── 📂 src/
│   ├── 📂 app/                # Configuración Express
│   ├── 📂 controllers/        # Endpoints de la API
│   ├── 📂 services/           # Lógica de negocio
│   ├── 📂 utils/              # Utilidades
│   ├── 📂 types/              # Definiciones TypeScript
│   ├── 📂 templates/          # Templates HTML (PDFs)
│   └── 📂 sri-firma-xml/      # Firma digital (Java)
├── 📂 prisma/
│   ├── schema.prisma          # Modelo de BD
│   └── seed.ts                # Datos iniciales
├── 📂 scripts/                # Scripts de gestión
├── 📂 dist/                   # Código compilado
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🎯 **CREDENCIALES POR DEFECTO**

```
Email:    admin@kotkasoft.com
Password: admin123
Rol:      Administrador
```

---

## 🚀 **DESPLIEGUE EN RENDER**

### **Build Command:**
```bash
npm install && npm run db:generate && npm run build
```

### **Start Command:**
```bash
node dist/index.js
```

### **Variables de Entorno Requeridas:**
- `DATABASE_URL` (Render lo crea automáticamente)
- `NODE_ENV=production`
- `PORT=3000`
- `ENCRYPTION_KEY` (32 caracteres)

Ver `DEPLOY_RENDER.md` y `RENDER_DEPLOY_FIX.md` para más detalles.

---

## 📚 **DOCUMENTACIÓN DISPONIBLE**

- **`GUIA_CONTROLADORES.md`** - Documentación completa de todos los endpoints
- **`DEPLOY_RENDER.md`** - Guía de despliegue en Render
- **`RENDER_DEPLOY_FIX.md`** - Solución de problemas de deploy

---

## 🔒 **SEGURIDAD**

- ✅ Contraseñas hasheadas con bcrypt
- ✅ Certificados encriptados con AES-256
- ✅ Validación de datos en todos los endpoints
- ✅ CORS configurado
- ✅ Manejo de errores centralizado

---

## 📋 **CARACTERÍSTICAS**

- ✅ Creación y autorización de facturas ante el SRI
- ✅ Firma digital XAdES-BES
- ✅ Generación de XML según estándares SRI
- ✅ Generación de PDF profesional
- ✅ Descarga de XML y PDF
- ✅ Multi-empresa (multi-tenancy)
- ✅ Gestión de productos con múltiples impuestos (IVA, ICE, IRBPNR)
- ✅ Gestión de clientes
- ✅ Métodos de pago según catálogo SRI
- ✅ Incremento automático de secuenciales
- ✅ Consultas por fechas
- ✅ Códigos de barras en facturas

---

## 🤝 **SOPORTE**

Para más información, consulta la documentación en:
- `GUIA_CONTROLADORES.md`
- Logs del servidor con `npm run dev`

---

## 📄 **LICENCIA**

Ver archivo `LICENSE.txt`

---

**¡Sistema listo para facturación electrónica en Ecuador!** 🇪🇨