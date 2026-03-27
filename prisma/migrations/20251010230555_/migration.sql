-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "document_type_id" UUID;

-- CreateTable
CREATE TABLE "document_types" (
    "id_document_type" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_types_pkey" PRIMARY KEY ("id_document_type")
);

-- CreateIndex
CREATE UNIQUE INDEX "document_types_code_key" ON "document_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "document_types_name_key" ON "document_types"("name");

-- CreateIndex
CREATE INDEX "document_types_code_idx" ON "document_types"("code");

-- CreateIndex
CREATE INDEX "document_types_name_idx" ON "document_types"("name");

-- CreateIndex
CREATE INDEX "document_types_is_active_idx" ON "document_types"("is_active");

-- CreateIndex
CREATE INDEX "invoices_document_type_id_idx" ON "invoices"("document_type_id");

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "document_types"("id_document_type") ON DELETE SET NULL ON UPDATE CASCADE;
