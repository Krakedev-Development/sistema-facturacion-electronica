-- AlterTable
ALTER TABLE "Establishment" ADD COLUMN     "email" TEXT,
ADD COLUMN     "logo_url" TEXT,
ADD COLUMN     "phone_number" TEXT,
ADD COLUMN     "regime" TEXT NOT NULL DEFAULT 'RÉGIMEN GENERAL';

-- CreateIndex
CREATE INDEX "Establishment_regime_idx" ON "Establishment"("regime");

-- CreateIndex
CREATE INDEX "Establishment_email_idx" ON "Establishment"("email");
