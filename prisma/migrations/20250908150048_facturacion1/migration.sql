-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "claveAcceso" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "xmlFirmado" TEXT NOT NULL,
    "xmlAutorizado" TEXT,
    "numeroAutorizacion" TEXT,
    "fechaAutorizacion" TEXT,
    "estab" TEXT NOT NULL,
    "ptoEmi" TEXT NOT NULL,
    "secuencial" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "ambiente" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "totalSinImpuestos" DOUBLE PRECISION NOT NULL,
    "totalConImpuestos" DOUBLE PRECISION NOT NULL,
    "totalDescuento" DOUBLE PRECISION NOT NULL,
    "moneda" TEXT NOT NULL,
    "tipoIdentificacionComprador" TEXT NOT NULL,
    "razonSocialComprador" TEXT NOT NULL,
    "identificacionComprador" TEXT NOT NULL,
    "emailCliente" TEXT,
    "fechaEmision" TEXT,
    "dirEstablecimiento" TEXT,
    "contribuyenteEspecial" TEXT,
    "obligadoContabilidad" TEXT,
    "comercioExterior" TEXT,
    "direccionComprador" TEXT,
    "propina" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Detail" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "codigoPrincipal" TEXT NOT NULL,
    "codigoAuxiliar" TEXT,
    "descripcion" TEXT NOT NULL,
    "unidadMedida" TEXT,
    "cantidad" DOUBLE PRECISION NOT NULL,
    "precioUnitario" DOUBLE PRECISION NOT NULL,
    "descuento" DOUBLE PRECISION NOT NULL,
    "precioTotalSinImpuesto" DOUBLE PRECISION NOT NULL,
    "codigoInterno" TEXT,
    "codigoAdicional" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Detail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailTax" (
    "id" TEXT NOT NULL,
    "detailId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "codigoPorcentaje" TEXT NOT NULL,
    "tarifa" DOUBLE PRECISION NOT NULL,
    "baseImponible" DOUBLE PRECISION NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DetailTax_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tax" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "codigoPorcentaje" TEXT NOT NULL,
    "tarifa" DOUBLE PRECISION NOT NULL,
    "baseImponible" DOUBLE PRECISION NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tax_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "formaPago" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "plazo" INTEGER NOT NULL DEFAULT 0,
    "unidadTiempo" TEXT NOT NULL DEFAULT 'dias',
    "metodoPago" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemConfig" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemLog" (
    "id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "context" TEXT,
    "claveAcceso" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SystemLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "certificateBase64" TEXT NOT NULL,
    "passwordEncrypted" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_claveAcceso_key" ON "Invoice"("claveAcceso");

-- CreateIndex
CREATE INDEX "Invoice_claveAcceso_idx" ON "Invoice"("claveAcceso");

-- CreateIndex
CREATE INDEX "Invoice_estado_idx" ON "Invoice"("estado");

-- CreateIndex
CREATE INDEX "Invoice_createdAt_idx" ON "Invoice"("createdAt");

-- CreateIndex
CREATE INDEX "Invoice_ruc_estab_ptoEmi_secuencial_idx" ON "Invoice"("ruc", "estab", "ptoEmi", "secuencial");

-- CreateIndex
CREATE INDEX "Invoice_ambiente_idx" ON "Invoice"("ambiente");

-- CreateIndex
CREATE INDEX "Invoice_fechaEmision_idx" ON "Invoice"("fechaEmision");

-- CreateIndex
CREATE INDEX "Detail_invoiceId_idx" ON "Detail"("invoiceId");

-- CreateIndex
CREATE INDEX "Detail_codigoPrincipal_idx" ON "Detail"("codigoPrincipal");

-- CreateIndex
CREATE INDEX "DetailTax_detailId_idx" ON "DetailTax"("detailId");

-- CreateIndex
CREATE INDEX "DetailTax_codigo_idx" ON "DetailTax"("codigo");

-- CreateIndex
CREATE INDEX "Tax_invoiceId_idx" ON "Tax"("invoiceId");

-- CreateIndex
CREATE INDEX "Tax_codigo_idx" ON "Tax"("codigo");

-- CreateIndex
CREATE INDEX "Payment_invoiceId_idx" ON "Payment"("invoiceId");

-- CreateIndex
CREATE INDEX "Payment_formaPago_idx" ON "Payment"("formaPago");

-- CreateIndex
CREATE UNIQUE INDEX "SystemConfig_key_key" ON "SystemConfig"("key");

-- CreateIndex
CREATE INDEX "SystemConfig_key_idx" ON "SystemConfig"("key");

-- CreateIndex
CREATE INDEX "SystemLog_level_idx" ON "SystemLog"("level");

-- CreateIndex
CREATE INDEX "SystemLog_createdAt_idx" ON "SystemLog"("createdAt");

-- CreateIndex
CREATE INDEX "SystemLog_claveAcceso_idx" ON "SystemLog"("claveAcceso");

-- CreateIndex
CREATE INDEX "Certificate_ruc_idx" ON "Certificate"("ruc");

-- CreateIndex
CREATE INDEX "Certificate_isActive_idx" ON "Certificate"("isActive");

-- CreateIndex
CREATE INDEX "Certificate_createdAt_idx" ON "Certificate"("createdAt");

-- AddForeignKey
ALTER TABLE "Detail" ADD CONSTRAINT "Detail_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailTax" ADD CONSTRAINT "DetailTax_detailId_fkey" FOREIGN KEY ("detailId") REFERENCES "Detail"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tax" ADD CONSTRAINT "Tax_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
