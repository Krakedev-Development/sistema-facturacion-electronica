/*
  Warnings:

  - The primary key for the `Certificate` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Certificate` table. All the data in the column will be lost.
  - The primary key for the `Detail` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Detail` table. All the data in the column will be lost.
  - You are about to drop the column `invoiceId` on the `Detail` table. All the data in the column will be lost.
  - The primary key for the `DetailTax` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `detailId` on the `DetailTax` table. All the data in the column will be lost.
  - You are about to drop the column `id` on the `DetailTax` table. All the data in the column will be lost.
  - The primary key for the `Invoice` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Invoice` table. All the data in the column will be lost.
  - The primary key for the `Payment` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Payment` table. All the data in the column will be lost.
  - You are about to drop the column `invoiceId` on the `Payment` table. All the data in the column will be lost.
  - The primary key for the `SystemConfig` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `SystemConfig` table. All the data in the column will be lost.
  - The primary key for the `SystemLog` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `SystemLog` table. All the data in the column will be lost.
  - The primary key for the `Tax` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `Tax` table. All the data in the column will be lost.
  - You are about to drop the column `invoiceId` on the `Tax` table. All the data in the column will be lost.
  - The required column `id_certificate` was added to the `Certificate` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `id_detail` was added to the `Detail` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `id_invoice` to the `Detail` table without a default value. This is not possible if the table is not empty.
  - Added the required column `id_detail` to the `DetailTax` table without a default value. This is not possible if the table is not empty.
  - The required column `id_detailTax` was added to the `DetailTax` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `id_invoice` was added to the `Invoice` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `id_invoice` to the `Payment` table without a default value. This is not possible if the table is not empty.
  - The required column `id_payment` was added to the `Payment` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `id_config` was added to the `SystemConfig` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `id_log` was added to the `SystemLog` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `id_invoice` to the `Tax` table without a default value. This is not possible if the table is not empty.
  - The required column `id_tax` was added to the `Tax` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- DropForeignKey
ALTER TABLE "Detail" DROP CONSTRAINT "Detail_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "DetailTax" DROP CONSTRAINT "DetailTax_detailId_fkey";

-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "Tax" DROP CONSTRAINT "Tax_invoiceId_fkey";

-- DropIndex
DROP INDEX "Detail_invoiceId_idx";

-- DropIndex
DROP INDEX "DetailTax_detailId_idx";

-- DropIndex
DROP INDEX "Payment_invoiceId_idx";

-- DropIndex
DROP INDEX "Tax_invoiceId_idx";

-- AlterTable
ALTER TABLE "Certificate" DROP CONSTRAINT "Certificate_pkey",
DROP COLUMN "id",
ADD COLUMN     "id_certificate" TEXT NOT NULL,
ADD CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id_certificate");

-- AlterTable
ALTER TABLE "Detail" DROP CONSTRAINT "Detail_pkey",
DROP COLUMN "id",
DROP COLUMN "invoiceId",
ADD COLUMN     "id_detail" TEXT NOT NULL,
ADD COLUMN     "id_invoice" TEXT NOT NULL,
ADD CONSTRAINT "Detail_pkey" PRIMARY KEY ("id_detail");

-- AlterTable
ALTER TABLE "DetailTax" DROP CONSTRAINT "DetailTax_pkey",
DROP COLUMN "detailId",
DROP COLUMN "id",
ADD COLUMN     "id_detail" TEXT NOT NULL,
ADD COLUMN     "id_detailTax" TEXT NOT NULL,
ADD CONSTRAINT "DetailTax_pkey" PRIMARY KEY ("id_detailTax");

-- AlterTable
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_pkey",
DROP COLUMN "id",
ADD COLUMN     "id_invoice" TEXT NOT NULL,
ADD CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id_invoice");

-- AlterTable
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_pkey",
DROP COLUMN "id",
DROP COLUMN "invoiceId",
ADD COLUMN     "id_invoice" TEXT NOT NULL,
ADD COLUMN     "id_payment" TEXT NOT NULL,
ADD CONSTRAINT "Payment_pkey" PRIMARY KEY ("id_payment");

-- AlterTable
ALTER TABLE "SystemConfig" DROP CONSTRAINT "SystemConfig_pkey",
DROP COLUMN "id",
ADD COLUMN     "id_config" TEXT NOT NULL,
ADD CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("id_config");

-- AlterTable
ALTER TABLE "SystemLog" DROP CONSTRAINT "SystemLog_pkey",
DROP COLUMN "id",
ADD COLUMN     "id_log" TEXT NOT NULL,
ADD CONSTRAINT "SystemLog_pkey" PRIMARY KEY ("id_log");

-- AlterTable
ALTER TABLE "Tax" DROP CONSTRAINT "Tax_pkey",
DROP COLUMN "id",
DROP COLUMN "invoiceId",
ADD COLUMN     "id_invoice" TEXT NOT NULL,
ADD COLUMN     "id_tax" TEXT NOT NULL,
ADD CONSTRAINT "Tax_pkey" PRIMARY KEY ("id_tax");

-- CreateIndex
CREATE INDEX "Detail_id_invoice_idx" ON "Detail"("id_invoice");

-- CreateIndex
CREATE INDEX "DetailTax_id_detail_idx" ON "DetailTax"("id_detail");

-- CreateIndex
CREATE INDEX "Payment_id_invoice_idx" ON "Payment"("id_invoice");

-- CreateIndex
CREATE INDEX "Tax_id_invoice_idx" ON "Tax"("id_invoice");

-- AddForeignKey
ALTER TABLE "Detail" ADD CONSTRAINT "Detail_id_invoice_fkey" FOREIGN KEY ("id_invoice") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailTax" ADD CONSTRAINT "DetailTax_id_detail_fkey" FOREIGN KEY ("id_detail") REFERENCES "Detail"("id_detail") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tax" ADD CONSTRAINT "Tax_id_invoice_fkey" FOREIGN KEY ("id_invoice") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_id_invoice_fkey" FOREIGN KEY ("id_invoice") REFERENCES "Invoice"("id_invoice") ON DELETE CASCADE ON UPDATE CASCADE;
