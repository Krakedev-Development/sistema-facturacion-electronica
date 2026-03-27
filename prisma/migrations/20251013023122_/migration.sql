-- AlterTable
ALTER TABLE "users" ADD COLUMN     "identification" TEXT;

-- CreateIndex
CREATE INDEX "users_identification_idx" ON "users"("identification");
