-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "invoice_number" TEXT;

-- CreateIndex
CREATE INDEX "invoices_invoice_number_idx" ON "invoices"("invoice_number");
