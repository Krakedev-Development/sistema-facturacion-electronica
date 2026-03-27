-- Script COMPLETO para corregir TODAS las tablas relacionadas con facturas en Neon
-- Ejecuta esto completo en tu base de datos Neon

-- Tabla principal
ALTER TABLE public.invoices
    ALTER COLUMN id_invoice SET DEFAULT gen_random_uuid();

-- Tablas relacionadas con facturas (LAS MÁS IMPORTANTES)
ALTER TABLE public.invoice_details
    ALTER COLUMN id_detail SET DEFAULT gen_random_uuid();

ALTER TABLE public.invoice_detail_taxes
    ALTER COLUMN id_detail_tax SET DEFAULT gen_random_uuid();

ALTER TABLE public.invoice_taxes
    ALTER COLUMN id_tax SET DEFAULT gen_random_uuid();

ALTER TABLE public.invoice_payments
    ALTER COLUMN id_payment SET DEFAULT gen_random_uuid();

-- Verificación final (opcional, para confirmar)
SELECT 
    table_name,
    column_name, 
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name IN ('invoices', 'invoice_details', 'invoice_detail_taxes', 'invoice_taxes', 'invoice_payments')
    AND column_name IN ('id_invoice', 'id_detail', 'id_detail_tax', 'id_tax', 'id_payment')
ORDER BY table_name, column_name;

