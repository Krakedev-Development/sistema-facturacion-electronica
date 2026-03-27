-- CreateTable
CREATE TABLE "password_encrypted" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_usuario" UUID NOT NULL,
    "refresh" TEXT NOT NULL,
    "revocado" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_encrypted_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "password_encrypted_id_usuario_idx" ON "password_encrypted"("id_usuario");

-- CreateIndex
CREATE INDEX "password_encrypted_revocado_idx" ON "password_encrypted"("revocado");

-- CreateIndex
CREATE INDEX "password_encrypted_expires_at_idx" ON "password_encrypted"("expires_at");

-- CreateIndex
CREATE INDEX "password_encrypted_created_at_idx" ON "password_encrypted"("created_at");

-- AddForeignKey
ALTER TABLE "password_encrypted" ADD CONSTRAINT "password_encrypted_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "users"("id_user") ON DELETE CASCADE ON UPDATE CASCADE;

