-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "environment_id" UUID;

-- CreateTable
CREATE TABLE "environments" (
    "id_environment" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "environments_pkey" PRIMARY KEY ("id_environment")
);

-- CreateIndex
CREATE UNIQUE INDEX "environments_code_key" ON "environments"("code");

-- CreateIndex
CREATE UNIQUE INDEX "environments_name_key" ON "environments"("name");

-- CreateIndex
CREATE INDEX "environments_code_idx" ON "environments"("code");

-- CreateIndex
CREATE INDEX "environments_name_idx" ON "environments"("name");

-- CreateIndex
CREATE INDEX "environments_is_active_idx" ON "environments"("is_active");

-- CreateIndex
CREATE INDEX "companies_environment_id_idx" ON "companies"("environment_id");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "environments"("id_environment") ON DELETE SET NULL ON UPDATE CASCADE;
