-- AlterTable
ALTER TABLE "admins" ALTER COLUMN "id_admin" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "id_audit" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "certificates" ALTER COLUMN "id_certificate" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "cities" ALTER COLUMN "id_city" SET DEFAULT gen_random_uuid(),
ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "companies" ALTER COLUMN "id_company" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "customers" ALTER COLUMN "id_customer" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "document_types" ALTER COLUMN "id_document_type" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "emission_points" ALTER COLUMN "id_emission_point" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "environments" ALTER COLUMN "id_environment" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "establishments" ALTER COLUMN "id_establishment" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "identification_types" ALTER COLUMN "id_identification_type" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "invoice_detail_taxes" ALTER COLUMN "id_detail_tax" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "invoice_details" ALTER COLUMN "id_detail" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "invoice_payments" ALTER COLUMN "id_payment" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "invoice_taxes" ALTER COLUMN "id_tax" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "invoices" ALTER COLUMN "id_invoice" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "payment_methods" ALTER COLUMN "id_payment_method" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "product_categories" ALTER COLUMN "id_category" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "product_price_history" ALTER COLUMN "id_price_history" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "product_taxes" ALTER COLUMN "id_product_tax" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "products" ALTER COLUMN "id_product" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "roles" ALTER COLUMN "id_role" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "system_configs" ALTER COLUMN "id_config" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "system_logs" ALTER COLUMN "id_log" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "tax_payer_types" ALTER COLUMN "id_tax_payer_type" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "tax_rates" ALTER COLUMN "id_tax_rate" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "tax_types" ALTER COLUMN "id_tax_type" SET DEFAULT gen_random_uuid();

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id_user" SET DEFAULT gen_random_uuid();
