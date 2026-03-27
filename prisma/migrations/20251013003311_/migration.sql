-- CreateTable
CREATE TABLE "tax_types" (
    "id_tax_type" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_types_pkey" PRIMARY KEY ("id_tax_type")
);

-- CreateTable
CREATE TABLE "tax_rates" (
    "id_tax_rate" UUID NOT NULL,
    "tax_type_id" UUID NOT NULL,
    "code_percentage" TEXT NOT NULL,
    "calc_mode" TEXT NOT NULL,
    "percent_value" DOUBLE PRECISION,
    "specific_value" DOUBLE PRECISION,
    "description" TEXT,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id_tax_rate")
);

-- CreateTable
CREATE TABLE "product_taxes" (
    "id_product_tax" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "tax_rate_id" UUID NOT NULL,
    "override_mode" TEXT,
    "override_percent" DOUBLE PRECISION,
    "override_specific" DOUBLE PRECISION,
    "is_default" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_taxes_pkey" PRIMARY KEY ("id_product_tax")
);

-- CreateIndex
CREATE UNIQUE INDEX "tax_types_code_key" ON "tax_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "tax_types_name_key" ON "tax_types"("name");

-- CreateIndex
CREATE INDEX "tax_types_code_idx" ON "tax_types"("code");

-- CreateIndex
CREATE INDEX "tax_types_name_idx" ON "tax_types"("name");

-- CreateIndex
CREATE INDEX "tax_types_is_active_idx" ON "tax_types"("is_active");

-- CreateIndex
CREATE INDEX "tax_rates_tax_type_id_idx" ON "tax_rates"("tax_type_id");

-- CreateIndex
CREATE INDEX "tax_rates_code_percentage_idx" ON "tax_rates"("code_percentage");

-- CreateIndex
CREATE INDEX "tax_rates_is_active_idx" ON "tax_rates"("is_active");

-- CreateIndex
CREATE INDEX "tax_rates_valid_from_idx" ON "tax_rates"("valid_from");

-- CreateIndex
CREATE INDEX "tax_rates_valid_to_idx" ON "tax_rates"("valid_to");

-- CreateIndex
CREATE UNIQUE INDEX "tax_rates_tax_type_id_code_percentage_key" ON "tax_rates"("tax_type_id", "code_percentage");

-- CreateIndex
CREATE INDEX "product_taxes_product_id_idx" ON "product_taxes"("product_id");

-- CreateIndex
CREATE INDEX "product_taxes_tax_rate_id_idx" ON "product_taxes"("tax_rate_id");

-- CreateIndex
CREATE INDEX "product_taxes_is_default_idx" ON "product_taxes"("is_default");

-- CreateIndex
CREATE INDEX "product_taxes_sort_order_idx" ON "product_taxes"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "product_taxes_product_id_tax_rate_id_key" ON "product_taxes"("product_id", "tax_rate_id");

-- AddForeignKey
ALTER TABLE "tax_rates" ADD CONSTRAINT "tax_rates_tax_type_id_fkey" FOREIGN KEY ("tax_type_id") REFERENCES "tax_types"("id_tax_type") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_taxes" ADD CONSTRAINT "product_taxes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id_product") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_taxes" ADD CONSTRAINT "product_taxes_tax_rate_id_fkey" FOREIGN KEY ("tax_rate_id") REFERENCES "tax_rates"("id_tax_rate") ON DELETE RESTRICT ON UPDATE CASCADE;
