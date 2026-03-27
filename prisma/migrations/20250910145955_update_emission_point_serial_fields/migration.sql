-- AlterTable
ALTER TABLE "EmissionPoint" ALTER COLUMN "current_serial" DROP DEFAULT,
ALTER COLUMN "current_serial" SET DATA TYPE TEXT,
ALTER COLUMN "initial_serial" DROP DEFAULT,
ALTER COLUMN "initial_serial" SET DATA TYPE TEXT;
