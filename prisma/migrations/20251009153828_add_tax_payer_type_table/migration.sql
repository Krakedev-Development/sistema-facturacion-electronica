/*
  Warnings:

  - You are about to drop the column `tax_payer_type` on the `customers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "customers" DROP COLUMN "tax_payer_type",
ADD COLUMN     "tax_payer_type_id" UUID;

-- CreateTable
CREATE TABLE "tax_payer_types" (
    "id_tax_payer_type" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_payer_types_pkey" PRIMARY KEY ("id_tax_payer_type")
);

-- CreateIndex
CREATE UNIQUE INDEX "tax_payer_types_code_key" ON "tax_payer_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "tax_payer_types_name_key" ON "tax_payer_types"("name");

-- CreateIndex
CREATE INDEX "tax_payer_types_code_idx" ON "tax_payer_types"("code");

-- CreateIndex
CREATE INDEX "tax_payer_types_name_idx" ON "tax_payer_types"("name");

-- CreateIndex
CREATE INDEX "tax_payer_types_is_active_idx" ON "tax_payer_types"("is_active");

-- CreateIndex
CREATE INDEX "customers_tax_payer_type_id_idx" ON "customers"("tax_payer_type_id");

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_tax_payer_type_id_fkey" FOREIGN KEY ("tax_payer_type_id") REFERENCES "tax_payer_types"("id_tax_payer_type") ON DELETE SET NULL ON UPDATE CASCADE;
