/*
  Warnings:

  - You are about to drop the `Certificate` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `City` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Company` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `EmissionPoint` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Establishment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Invoice` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InvoiceDetail` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InvoiceDetailTax` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InvoicePayment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `InvoiceTax` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Role` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SystemConfig` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SystemLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Certificate" DROP CONSTRAINT "Certificate_company_id_fkey";

-- DropForeignKey
ALTER TABLE "Company" DROP CONSTRAINT "Company_city_id_fkey";

-- DropForeignKey
ALTER TABLE "EmissionPoint" DROP CONSTRAINT "EmissionPoint_establishment_id_fkey";

-- DropForeignKey
ALTER TABLE "Establishment" DROP CONSTRAINT "Establishment_company_id_fkey";

-- DropForeignKey
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_company_id_fkey";

-- DropForeignKey
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_emission_point_id_fkey";

-- DropForeignKey
ALTER TABLE "InvoiceDetail" DROP CONSTRAINT "InvoiceDetail_invoice_id_fkey";

-- DropForeignKey
ALTER TABLE "InvoiceDetailTax" DROP CONSTRAINT "InvoiceDetailTax_detail_id_fkey";

-- DropForeignKey
ALTER TABLE "InvoicePayment" DROP CONSTRAINT "InvoicePayment_invoice_id_fkey";

-- DropForeignKey
ALTER TABLE "InvoiceTax" DROP CONSTRAINT "InvoiceTax_invoice_id_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_company_id_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_role_id_fkey";

-- DropTable
DROP TABLE "Certificate";

-- DropTable
DROP TABLE "City";

-- DropTable
DROP TABLE "Company";

-- DropTable
DROP TABLE "EmissionPoint";

-- DropTable
DROP TABLE "Establishment";

-- DropTable
DROP TABLE "Invoice";

-- DropTable
DROP TABLE "InvoiceDetail";

-- DropTable
DROP TABLE "InvoiceDetailTax";

-- DropTable
DROP TABLE "InvoicePayment";

-- DropTable
DROP TABLE "InvoiceTax";

-- DropTable
DROP TABLE "Role";

-- DropTable
DROP TABLE "SystemConfig";

-- DropTable
DROP TABLE "SystemLog";

-- DropTable
DROP TABLE "User";

-- CreateTable
CREATE TABLE "cities" (
    "id_city" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id_city")
);

-- CreateTable
CREATE TABLE "roles" (
    "id_role" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code_role" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id_role")
);

-- CreateTable
CREATE TABLE "companies" (
    "id_company" UUID NOT NULL,
    "ruc" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "commercial_name" TEXT NOT NULL,
    "legal_representative" TEXT NOT NULL,
    "matrix_address" TEXT NOT NULL,
    "city_id" UUID NOT NULL,
    "phone_number" TEXT,
    "email" TEXT,
    "website" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id_company")
);

-- CreateTable
CREATE TABLE "establishments" (
    "id_establishment" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "establishment_number" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "logo_url" TEXT,
    "regime" TEXT NOT NULL DEFAULT 'RÉGIMEN GENERAL',
    "phone_number" TEXT,
    "email" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "establishments_pkey" PRIMARY KEY ("id_establishment")
);

-- CreateTable
CREATE TABLE "emission_points" (
    "id_emission_point" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "emission_number" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "current_serial" TEXT NOT NULL,
    "initial_serial" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emission_points_pkey" PRIMARY KEY ("id_emission_point")
);

-- CreateTable
CREATE TABLE "users" (
    "id_user" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "phone_number" TEXT,
    "avatar_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "product_categories" (
    "id_category" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "parent_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id_category")
);

-- CreateTable
CREATE TABLE "products" (
    "id_product" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "category_id" UUID,
    "main_code" TEXT NOT NULL,
    "auxiliary_code" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "unit_measure" TEXT,
    "current_price" DOUBLE PRECISION NOT NULL,
    "cost_price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "stock_quantity" INTEGER NOT NULL DEFAULT 0,
    "min_stock" INTEGER NOT NULL DEFAULT 0,
    "max_stock" INTEGER,
    "has_iva" BOOLEAN NOT NULL DEFAULT true,
    "iva_percentage" DOUBLE PRECISION NOT NULL DEFAULT 12,
    "has_ice" BOOLEAN NOT NULL DEFAULT false,
    "ice_percentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id_product")
);

-- CreateTable
CREATE TABLE "product_price_history" (
    "id_price_history" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "old_price" DOUBLE PRECISION NOT NULL,
    "new_price" DOUBLE PRECISION NOT NULL,
    "old_cost" DOUBLE PRECISION NOT NULL,
    "new_cost" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "effective_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_price_history_pkey" PRIMARY KEY ("id_price_history")
);

-- CreateTable
CREATE TABLE "customers" (
    "id_customer" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "identification_type" TEXT NOT NULL,
    "identification" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "commercial_name" TEXT,
    "email" TEXT,
    "phone_number" TEXT,
    "mobile_number" TEXT,
    "address" TEXT,
    "city_id" UUID,
    "tax_payer_type" TEXT,
    "is_special_contributor" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id_customer")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id_invoice" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "emission_point_id" UUID NOT NULL,
    "customer_id" UUID,
    "access_key" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "signed_xml" TEXT NOT NULL,
    "authorized_xml" TEXT,
    "authorization_number" TEXT,
    "authorization_date" TEXT,
    "sequential_number" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "total_without_taxes" DOUBLE PRECISION NOT NULL,
    "total_with_taxes" DOUBLE PRECISION NOT NULL,
    "total_discount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'DOLAR',
    "customer_identification_type" TEXT NOT NULL,
    "customer_business_name" TEXT NOT NULL,
    "customer_identification" TEXT NOT NULL,
    "customer_email" TEXT,
    "emission_date" TEXT,
    "establishment_address" TEXT,
    "special_contributor" TEXT,
    "required_accounting" TEXT,
    "foreign_trade" TEXT,
    "customer_address" TEXT,
    "tip" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id_invoice")
);

-- CreateTable
CREATE TABLE "invoice_details" (
    "id_detail" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "product_id" UUID,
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

    CONSTRAINT "invoice_details_pkey" PRIMARY KEY ("id_detail")
);

-- CreateTable
CREATE TABLE "invoice_detail_taxes" (
    "id_detail_tax" UUID NOT NULL,
    "detail_id" UUID NOT NULL,
    "tax_code" TEXT NOT NULL,
    "percentage_code" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "taxable_base" DOUBLE PRECISION NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_detail_taxes_pkey" PRIMARY KEY ("id_detail_tax")
);

-- CreateTable
CREATE TABLE "invoice_taxes" (
    "id_tax" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "tax_code" TEXT NOT NULL,
    "percentage_code" TEXT NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "taxable_base" DOUBLE PRECISION NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_taxes_pkey" PRIMARY KEY ("id_tax")
);

-- CreateTable
CREATE TABLE "payment_methods" (
    "id_payment_method" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_methods_pkey" PRIMARY KEY ("id_payment_method")
);

-- CreateTable
CREATE TABLE "invoice_payments" (
    "id_payment" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "payment_method_id" UUID NOT NULL,
    "payment_type" TEXT NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "term" INTEGER NOT NULL DEFAULT 0,
    "time_unit" TEXT NOT NULL DEFAULT 'days',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_payments_pkey" PRIMARY KEY ("id_payment")
);

-- CreateTable
CREATE TABLE "system_configs" (
    "id_config" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_configs_pkey" PRIMARY KEY ("id_config")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id_certificate" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "certificate_base64" TEXT NOT NULL,
    "password_encrypted" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "issuer" TEXT,
    "subject" TEXT,
    "serial_number" TEXT,
    "valid_from" TIMESTAMP(3),
    "valid_to" TIMESTAMP(3),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id_certificate")
);

-- CreateTable
CREATE TABLE "system_logs" (
    "id_log" UUID NOT NULL,
    "level" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "context" TEXT,
    "access_key" TEXT,
    "company_id" UUID,
    "user_id" UUID,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "stack_trace" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_logs_pkey" PRIMARY KEY ("id_log")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id_audit" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID,
    "old_values" TEXT,
    "new_values" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id_audit")
);

-- CreateIndex
CREATE UNIQUE INDEX "cities_name_key" ON "cities"("name");

-- CreateIndex
CREATE INDEX "cities_name_idx" ON "cities"("name");

-- CreateIndex
CREATE INDEX "cities_is_active_idx" ON "cities"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_role_key" ON "roles"("code_role");

-- CreateIndex
CREATE INDEX "roles_name_idx" ON "roles"("name");

-- CreateIndex
CREATE INDEX "roles_code_role_idx" ON "roles"("code_role");

-- CreateIndex
CREATE INDEX "roles_is_active_idx" ON "roles"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "companies_ruc_key" ON "companies"("ruc");

-- CreateIndex
CREATE INDEX "companies_ruc_idx" ON "companies"("ruc");

-- CreateIndex
CREATE INDEX "companies_business_name_idx" ON "companies"("business_name");

-- CreateIndex
CREATE INDEX "companies_is_active_idx" ON "companies"("is_active");

-- CreateIndex
CREATE INDEX "companies_city_id_idx" ON "companies"("city_id");

-- CreateIndex
CREATE INDEX "establishments_company_id_idx" ON "establishments"("company_id");

-- CreateIndex
CREATE INDEX "establishments_establishment_number_idx" ON "establishments"("establishment_number");

-- CreateIndex
CREATE INDEX "establishments_is_active_idx" ON "establishments"("is_active");

-- CreateIndex
CREATE INDEX "establishments_regime_idx" ON "establishments"("regime");

-- CreateIndex
CREATE INDEX "establishments_email_idx" ON "establishments"("email");

-- CreateIndex
CREATE UNIQUE INDEX "establishments_company_id_establishment_number_key" ON "establishments"("company_id", "establishment_number");

-- CreateIndex
CREATE INDEX "emission_points_establishment_id_idx" ON "emission_points"("establishment_id");

-- CreateIndex
CREATE INDEX "emission_points_emission_number_idx" ON "emission_points"("emission_number");

-- CreateIndex
CREATE INDEX "emission_points_is_active_idx" ON "emission_points"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "emission_points_establishment_id_emission_number_key" ON "emission_points"("establishment_id", "emission_number");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_company_id_idx" ON "users"("company_id");

-- CreateIndex
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

-- CreateIndex
CREATE INDEX "product_categories_company_id_idx" ON "product_categories"("company_id");

-- CreateIndex
CREATE INDEX "product_categories_name_idx" ON "product_categories"("name");

-- CreateIndex
CREATE INDEX "product_categories_is_active_idx" ON "product_categories"("is_active");

-- CreateIndex
CREATE INDEX "product_categories_parent_id_idx" ON "product_categories"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_categories_company_id_name_key" ON "product_categories"("company_id", "name");

-- CreateIndex
CREATE INDEX "products_company_id_idx" ON "products"("company_id");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE INDEX "products_main_code_idx" ON "products"("main_code");

-- CreateIndex
CREATE INDEX "products_name_idx" ON "products"("name");

-- CreateIndex
CREATE INDEX "products_is_active_idx" ON "products"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "products_company_id_main_code_key" ON "products"("company_id", "main_code");

-- CreateIndex
CREATE INDEX "product_price_history_product_id_idx" ON "product_price_history"("product_id");

-- CreateIndex
CREATE INDEX "product_price_history_effective_date_idx" ON "product_price_history"("effective_date");

-- CreateIndex
CREATE INDEX "customers_company_id_idx" ON "customers"("company_id");

-- CreateIndex
CREATE INDEX "customers_identification_idx" ON "customers"("identification");

-- CreateIndex
CREATE INDEX "customers_business_name_idx" ON "customers"("business_name");

-- CreateIndex
CREATE INDEX "customers_email_idx" ON "customers"("email");

-- CreateIndex
CREATE INDEX "customers_is_active_idx" ON "customers"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "customers_company_id_identification_key" ON "customers"("company_id", "identification");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_access_key_key" ON "invoices"("access_key");

-- CreateIndex
CREATE INDEX "invoices_access_key_idx" ON "invoices"("access_key");

-- CreateIndex
CREATE INDEX "invoices_status_idx" ON "invoices"("status");

-- CreateIndex
CREATE INDEX "invoices_created_at_idx" ON "invoices"("created_at");

-- CreateIndex
CREATE INDEX "invoices_company_id_idx" ON "invoices"("company_id");

-- CreateIndex
CREATE INDEX "invoices_customer_id_idx" ON "invoices"("customer_id");

-- CreateIndex
CREATE INDEX "invoices_emission_point_id_idx" ON "invoices"("emission_point_id");

-- CreateIndex
CREATE INDEX "invoices_sequential_number_idx" ON "invoices"("sequential_number");

-- CreateIndex
CREATE INDEX "invoices_environment_idx" ON "invoices"("environment");

-- CreateIndex
CREATE INDEX "invoices_emission_date_idx" ON "invoices"("emission_date");

-- CreateIndex
CREATE INDEX "invoice_details_invoice_id_idx" ON "invoice_details"("invoice_id");

-- CreateIndex
CREATE INDEX "invoice_details_product_id_idx" ON "invoice_details"("product_id");

-- CreateIndex
CREATE INDEX "invoice_details_main_code_idx" ON "invoice_details"("main_code");

-- CreateIndex
CREATE INDEX "invoice_detail_taxes_detail_id_idx" ON "invoice_detail_taxes"("detail_id");

-- CreateIndex
CREATE INDEX "invoice_detail_taxes_tax_code_idx" ON "invoice_detail_taxes"("tax_code");

-- CreateIndex
CREATE INDEX "invoice_taxes_invoice_id_idx" ON "invoice_taxes"("invoice_id");

-- CreateIndex
CREATE INDEX "invoice_taxes_tax_code_idx" ON "invoice_taxes"("tax_code");

-- CreateIndex
CREATE UNIQUE INDEX "payment_methods_code_key" ON "payment_methods"("code");

-- CreateIndex
CREATE UNIQUE INDEX "payment_methods_name_key" ON "payment_methods"("name");

-- CreateIndex
CREATE INDEX "payment_methods_code_idx" ON "payment_methods"("code");

-- CreateIndex
CREATE INDEX "payment_methods_name_idx" ON "payment_methods"("name");

-- CreateIndex
CREATE INDEX "payment_methods_is_active_idx" ON "payment_methods"("is_active");

-- CreateIndex
CREATE INDEX "invoice_payments_invoice_id_idx" ON "invoice_payments"("invoice_id");

-- CreateIndex
CREATE INDEX "invoice_payments_payment_method_id_idx" ON "invoice_payments"("payment_method_id");

-- CreateIndex
CREATE INDEX "invoice_payments_payment_type_idx" ON "invoice_payments"("payment_type");

-- CreateIndex
CREATE UNIQUE INDEX "system_configs_key_key" ON "system_configs"("key");

-- CreateIndex
CREATE INDEX "system_configs_key_idx" ON "system_configs"("key");

-- CreateIndex
CREATE INDEX "system_configs_is_active_idx" ON "system_configs"("is_active");

-- CreateIndex
CREATE INDEX "certificates_company_id_idx" ON "certificates"("company_id");

-- CreateIndex
CREATE INDEX "certificates_status_idx" ON "certificates"("status");

-- CreateIndex
CREATE INDEX "certificates_is_active_idx" ON "certificates"("is_active");

-- CreateIndex
CREATE INDEX "certificates_valid_to_idx" ON "certificates"("valid_to");

-- CreateIndex
CREATE INDEX "system_logs_level_idx" ON "system_logs"("level");

-- CreateIndex
CREATE INDEX "system_logs_created_at_idx" ON "system_logs"("created_at");

-- CreateIndex
CREATE INDEX "system_logs_access_key_idx" ON "system_logs"("access_key");

-- CreateIndex
CREATE INDEX "system_logs_company_id_idx" ON "system_logs"("company_id");

-- CreateIndex
CREATE INDEX "system_logs_user_id_idx" ON "system_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_idx" ON "audit_logs"("entity_type");

-- CreateIndex
CREATE INDEX "audit_logs_entity_id_idx" ON "audit_logs"("entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id_city") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "establishments" ADD CONSTRAINT "establishments_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emission_points" ADD CONSTRAINT "emission_points_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishments"("id_establishment") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id_role") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "product_categories"("id_category") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id_category") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_price_history" ADD CONSTRAINT "product_price_history_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id_product") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id_city") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_emission_point_id_fkey" FOREIGN KEY ("emission_point_id") REFERENCES "emission_points"("id_emission_point") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id_customer") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_details" ADD CONSTRAINT "invoice_details_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_details" ADD CONSTRAINT "invoice_details_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id_product") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_detail_taxes" ADD CONSTRAINT "invoice_detail_taxes_detail_id_fkey" FOREIGN KEY ("detail_id") REFERENCES "invoice_details"("id_detail") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_taxes" ADD CONSTRAINT "invoice_taxes_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payments" ADD CONSTRAINT "invoice_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payments" ADD CONSTRAINT "invoice_payments_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods"("id_payment_method") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id_company") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE CASCADE ON UPDATE CASCADE;
