/*
  Warnings:

  - You are about to drop the column `certificateBase64` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `passwordEncrypted` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `ruc` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Certificate` table. All the data in the column will be lost.
  - You are about to drop the column `ambiente` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `claveAcceso` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `comercioExterior` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `contribuyenteEspecial` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `dirEstablecimiento` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `direccionComprador` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `emailCliente` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `estab` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `estado` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `fechaAutorizacion` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `fechaEmision` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `identificacionComprador` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `moneda` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `numeroAutorizacion` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `obligadoContabilidad` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `propina` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `ptoEmi` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `razonSocial` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `razonSocialComprador` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `ruc` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `secuencial` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `tipoIdentificacionComprador` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `totalConImpuestos` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `totalDescuento` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `totalSinImpuestos` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `xmlAutorizado` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `xmlFirmado` on the `Invoice` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `SystemConfig` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `SystemConfig` table. All the data in the column will be lost.
  - You are about to drop the column `claveAcceso` on the `SystemLog` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `SystemLog` table. All the data in the column will be lost.
  - You are about to drop the `Detail` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DetailTax` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Payment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Tax` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[access_key]` on the table `Invoice` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `certificate_base64` to the `Certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `company_id` to the `Certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `password_encrypted` to the `Certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `Certificate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `access_key` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `company_id` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currency` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_business_name` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_identification` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `customer_identification_type` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `emission_point_id` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `environment` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sequential_number` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `signed_xml` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `status` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_discount` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_with_taxes` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_without_taxes` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `Invoice` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `SystemConfig` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Detail" DROP CONSTRAINT "Detail_id_invoice_fkey";

-- DropForeignKey
ALTER TABLE "DetailTax" DROP CONSTRAINT "DetailTax_id_detail_fkey";

-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_id_invoice_fkey";

-- DropForeignKey
ALTER TABLE "Tax" DROP CONSTRAINT "Tax_id_invoice_fkey";

-- DropIndex
DROP INDEX "Certificate_createdAt_idx";

-- DropIndex
DROP INDEX "Certificate_isActive_idx";

-- DropIndex
DROP INDEX "Certificate_ruc_idx";

-- DropIndex
DROP INDEX "Invoice_ambiente_idx";

-- DropIndex
DROP INDEX "Invoice_claveAcceso_idx";

-- DropIndex
DROP INDEX "Invoice_claveAcceso_key";

-- DropIndex
DROP INDEX "Invoice_createdAt_idx";

-- DropIndex
DROP INDEX "Invoice_estado_idx";

-- DropIndex
DROP INDEX "Invoice_fechaEmision_idx";

-- DropIndex
DROP INDEX "Invoice_ruc_estab_ptoEmi_secuencial_idx";

-- DropIndex
DROP INDEX "SystemLog_claveAcceso_idx";

-- DropIndex
DROP INDEX "SystemLog_createdAt_idx";

-- AlterTable
ALTER TABLE "Certificate" DROP COLUMN "certificateBase64",
DROP COLUMN "createdAt",
DROP COLUMN "isActive",
DROP COLUMN "passwordEncrypted",
DROP COLUMN "ruc",
DROP COLUMN "updatedAt",
ADD COLUMN     "certificate_base64" TEXT NOT NULL,
ADD COLUMN     "company_id" TEXT NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "password_encrypted" TEXT NOT NULL,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Invoice" DROP COLUMN "ambiente",
DROP COLUMN "claveAcceso",
DROP COLUMN "comercioExterior",
DROP COLUMN "contribuyenteEspecial",
DROP COLUMN "createdAt",
DROP COLUMN "dirEstablecimiento",
DROP COLUMN "direccionComprador",
DROP COLUMN "emailCliente",
DROP COLUMN "estab",
DROP COLUMN "estado",
DROP COLUMN "fechaAutorizacion",
DROP COLUMN "fechaEmision",
DROP COLUMN "identificacionComprador",
DROP COLUMN "moneda",
DROP COLUMN "numeroAutorizacion",
DROP COLUMN "obligadoContabilidad",
DROP COLUMN "propina",
DROP COLUMN "ptoEmi",
DROP COLUMN "razonSocial",
DROP COLUMN "razonSocialComprador",
DROP COLUMN "ruc",
DROP COLUMN "secuencial",
DROP COLUMN "tipoIdentificacionComprador",
DROP COLUMN "totalConImpuestos",
DROP COLUMN "totalDescuento",
DROP COLUMN "totalSinImpuestos",
DROP COLUMN "updatedAt",
DROP COLUMN "xmlAutorizado",
DROP COLUMN "xmlFirmado",
ADD COLUMN     "access_key" TEXT NOT NULL,
ADD COLUMN     "authorization_date" TEXT,
ADD COLUMN     "authorization_number" TEXT,
ADD COLUMN     "authorized_xml" TEXT,
ADD COLUMN     "company_id" TEXT NOT NULL,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "currency" TEXT NOT NULL,
ADD COLUMN     "customer_address" TEXT,
ADD COLUMN     "customer_business_name" TEXT NOT NULL,
ADD COLUMN     "customer_email" TEXT,
ADD COLUMN     "customer_identification" TEXT NOT NULL,
ADD COLUMN     "customer_identification_type" TEXT NOT NULL,
ADD COLUMN     "emission_date" TEXT,
ADD COLUMN     "emission_point_id" TEXT NOT NULL,
ADD COLUMN     "environment" TEXT NOT NULL,
ADD COLUMN     "establishment_address" TEXT,
ADD COLUMN     "foreign_trade" TEXT,
ADD COLUMN     "required_accounting" TEXT,
ADD COLUMN     "sequential_number" TEXT NOT NULL,
ADD COLUMN     "signed_xml" TEXT NOT NULL,
ADD COLUMN     "special_contributor" TEXT,
ADD COLUMN     "status" TEXT NOT NULL,
ADD COLUMN     "tip" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "total_discount" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "total_with_taxes" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "total_without_taxes" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "SystemConfig" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "SystemLog" DROP COLUMN "claveAcceso",
DROP COLUMN "createdAt",
ADD COLUMN     "access_key" TEXT,
ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- DropTable
DROP TABLE "Detail";

-- DropTable
DROP TABLE "DetailTax";

-- DropTable
DROP TABLE "Payment";

-- DropTable
DROP TABLE "Tax";

-- CreateTable
CREATE TABLE "City" (
    "id_city" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "City_pkey" PRIMARY KEY ("id_city")
);

-- CreateTable
CREATE TABLE "Role" (
    "id_role" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code_role" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id_role")
);

-- CreateTable
CREATE TABLE "Company" (
    "id_company" TEXT NOT NULL,
    "ruc" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "commercial_name" TEXT NOT NULL,
    "legal_representative" TEXT NOT NULL,
    "matrix_address" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id_company")
);

-- CreateTable
CREATE TABLE "Establishment" (
    "id_establishment" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "establishment_number" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Establishment_pkey" PRIMARY KEY ("id_establishment")
);

-- CreateTable
CREATE TABLE "EmissionPoint" (
    "id_emission_point" TEXT NOT NULL,
    "establishment_id" TEXT NOT NULL,
    "emission_number" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "current_serial" INTEGER NOT NULL DEFAULT 0,
    "initial_serial" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmissionPoint_pkey" PRIMARY KEY ("id_emission_point")
);

-- CreateTable
CREATE TABLE "User" (
    "id_user" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "InvoiceDetail" (
    "id_detail" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "main_code" TEXT NOT NULL,
    "auxiliary_code" TEXT,
    "description" TEXT NOT NULL,
    "unit_measure" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit_price" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL,
    "total_without_tax" DOUBLE PRECISION NOT NULL,
    "internal_code" TEXT,
    "additional_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoiceDetail_pkey" PRIMARY KEY ("id_detail")
);

-- CreateTable
CREATE TABLE "InvoiceDetailTax" (
    "id_detail_tax" TEXT NOT NULL,
    "detail_id" TEXT NOT NULL,
    "tax_code" TEXT NOT NULL,
    "percentage_code" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "taxable_base" DOUBLE PRECISION NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoiceDetailTax_pkey" PRIMARY KEY ("id_detail_tax")
);

-- CreateTable
CREATE TABLE "InvoiceTax" (
    "id_tax" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "tax_code" TEXT NOT NULL,
    "percentage_code" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "taxable_base" DOUBLE PRECISION NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoiceTax_pkey" PRIMARY KEY ("id_tax")
);

-- CreateTable
CREATE TABLE "InvoicePayment" (
    "id_payment" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "payment_type" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "term" INTEGER NOT NULL DEFAULT 0,
    "time_unit" TEXT NOT NULL DEFAULT 'days',
    "payment_method" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvoicePayment_pkey" PRIMARY KEY ("id_payment")
);

-- CreateIndex
CREATE UNIQUE INDEX "City_name_key" ON "City"("name");

-- CreateIndex
CREATE INDEX "City_name_idx" ON "City"("name");

-- CreateIndex
CREATE INDEX "City_is_active_idx" ON "City"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Role_code_role_key" ON "Role"("code_role");

-- CreateIndex
CREATE INDEX "Role_name_idx" ON "Role"("name");

-- CreateIndex
CREATE INDEX "Role_code_role_idx" ON "Role"("code_role");

-- CreateIndex
CREATE INDEX "Role_is_active_idx" ON "Role"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "Company_ruc_key" ON "Company"("ruc");

-- CreateIndex
CREATE INDEX "Company_ruc_idx" ON "Company"("ruc");

-- CreateIndex
CREATE INDEX "Company_business_name_idx" ON "Company"("business_name");

-- CreateIndex
CREATE INDEX "Company_is_active_idx" ON "Company"("is_active");

-- CreateIndex
CREATE INDEX "Company_city_id_idx" ON "Company"("city_id");

-- CreateIndex
CREATE INDEX "Establishment_company_id_idx" ON "Establishment"("company_id");

-- CreateIndex
CREATE INDEX "Establishment_establishment_number_idx" ON "Establishment"("establishment_number");

-- CreateIndex
CREATE INDEX "Establishment_is_active_idx" ON "Establishment"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "Establishment_company_id_establishment_number_key" ON "Establishment"("company_id", "establishment_number");

-- CreateIndex
CREATE INDEX "EmissionPoint_establishment_id_idx" ON "EmissionPoint"("establishment_id");

-- CreateIndex
CREATE INDEX "EmissionPoint_emission_number_idx" ON "EmissionPoint"("emission_number");

-- CreateIndex
CREATE INDEX "EmissionPoint_is_active_idx" ON "EmissionPoint"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "EmissionPoint_establishment_id_emission_number_key" ON "EmissionPoint"("establishment_id", "emission_number");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_company_id_idx" ON "User"("company_id");

-- CreateIndex
CREATE INDEX "User_role_id_idx" ON "User"("role_id");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_is_active_idx" ON "User"("is_active");

-- CreateIndex
CREATE INDEX "InvoiceDetail_invoice_id_idx" ON "InvoiceDetail"("invoice_id");

-- CreateIndex
CREATE INDEX "InvoiceDetail_main_code_idx" ON "InvoiceDetail"("main_code");

-- CreateIndex
CREATE INDEX "InvoiceDetailTax_detail_id_idx" ON "InvoiceDetailTax"("detail_id");

-- CreateIndex
CREATE INDEX "InvoiceDetailTax_tax_code_idx" ON "InvoiceDetailTax"("tax_code");

-- CreateIndex
CREATE INDEX "InvoiceTax_invoice_id_idx" ON "InvoiceTax"("invoice_id");

-- CreateIndex
CREATE INDEX "InvoiceTax_tax_code_idx" ON "InvoiceTax"("tax_code");

-- CreateIndex
CREATE INDEX "InvoicePayment_invoice_id_idx" ON "InvoicePayment"("invoice_id");

-- CreateIndex
CREATE INDEX "InvoicePayment_payment_type_idx" ON "InvoicePayment"("payment_type");

-- CreateIndex
CREATE INDEX "Certificate_company_id_idx" ON "Certificate"("company_id");

-- CreateIndex
CREATE INDEX "Certificate_is_active_idx" ON "Certificate"("is_active");

-- CreateIndex
CREATE INDEX "Certificate_created_at_idx" ON "Certificate"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_access_key_key" ON "Invoice"("access_key");

-- CreateIndex
CREATE INDEX "Invoice_access_key_idx" ON "Invoice"("access_key");

-- CreateIndex
CREATE INDEX "Invoice_status_idx" ON "Invoice"("status");

-- CreateIndex
CREATE INDEX "Invoice_created_at_idx" ON "Invoice"("created_at");

-- CreateIndex
CREATE INDEX "Invoice_company_id_sequential_number_idx" ON "Invoice"("company_id", "sequential_number");

-- CreateIndex
CREATE INDEX "Invoice_environment_idx" ON "Invoice"("environment");

-- CreateIndex
CREATE INDEX "Invoice_emission_date_idx" ON "Invoice"("emission_date");

-- CreateIndex
CREATE INDEX "SystemLog_created_at_idx" ON "SystemLog"("created_at");

-- CreateIndex
CREATE INDEX "SystemLog_access_key_idx" ON "SystemLog"("access_key");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "City"("id_city") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Establishment" ADD CONSTRAINT "Establishment_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id_company") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmissionPoint" ADD CONSTRAINT "EmissionPoint_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "Establishment"("id_establishment") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id_company") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "Role"("id_role") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id_company") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_emission_point_id_fkey" FOREIGN KEY ("emission_point_id") REFERENCES "EmissionPoint"("id_emission_point") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceDetail" ADD CONSTRAINT "InvoiceDetail_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceDetailTax" ADD CONSTRAINT "InvoiceDetailTax_detail_id_fkey" FOREIGN KEY ("detail_id") REFERENCES "InvoiceDetail"("id_detail") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceTax" ADD CONSTRAINT "InvoiceTax_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoicePayment" ADD CONSTRAINT "InvoicePayment_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Company"("id_company") ON DELETE RESTRICT ON UPDATE CASCADE;
