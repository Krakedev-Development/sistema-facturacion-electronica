/*
  Warnings:

  - You are about to drop the column `identification_type` on the `customers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "identification_type_id" UUID;

-- AlterTable
ALTER TABLE "customers" DROP COLUMN "identification_type",
ADD COLUMN     "identification_type_id" UUID;

-- CreateTable
CREATE TABLE "identification_types" (
    "id_identification_type" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identification_types_pkey" PRIMARY KEY ("id_identification_type")
);

-- CreateIndex
CREATE UNIQUE INDEX "identification_types_code_key" ON "identification_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "identification_types_name_key" ON "identification_types"("name");

-- CreateIndex
CREATE INDEX "identification_types_code_idx" ON "identification_types"("code");

-- CreateIndex
CREATE INDEX "identification_types_name_idx" ON "identification_types"("name");

-- CreateIndex
CREATE INDEX "identification_types_is_active_idx" ON "identification_types"("is_active");

-- CreateIndex
CREATE INDEX "companies_identification_type_id_idx" ON "companies"("identification_type_id");

-- CreateIndex
CREATE INDEX "customers_identification_type_id_idx" ON "customers"("identification_type_id");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_identification_type_id_fkey" FOREIGN KEY ("identification_type_id") REFERENCES "identification_types"("id_identification_type") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_identification_type_id_fkey" FOREIGN KEY ("identification_type_id") REFERENCES "identification_types"("id_identification_type") ON DELETE SET NULL ON UPDATE CASCADE;
