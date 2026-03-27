-- Script para VERIFICAR y CORREGIR los DEFAULT en Neon
-- Ejecuta esto en tu base de datos Neon conectada a Render

-- 1. VERIFICAR el estado actual de invoice_details
SELECT 
    column_name, 
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'invoice_details'
    AND column_name = 'id_detail';

-- 2. Si el DEFAULT no está configurado, ejecutar esto:
ALTER TABLE public.invoice_details
    ALTER COLUMN id_detail SET DEFAULT gen_random_uuid();

-- 3. VERIFICAR también invoice_detail_taxes
SELECT 
    column_name, 
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'invoice_detail_taxes'
    AND column_name = 'id_detail_tax';

-- 4. Si no tiene DEFAULT, ejecutar:
ALTER TABLE public.invoice_detail_taxes
    ALTER COLUMN id_detail_tax SET DEFAULT gen_random_uuid();

-- 5. VERIFICAR invoice_taxes
SELECT 
    column_name, 
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'invoice_taxes'
    AND column_name = 'id_tax';

-- 6. Si no tiene DEFAULT, ejecutar:
ALTER TABLE public.invoice_taxes
    ALTER COLUMN id_tax SET DEFAULT gen_random_uuid();

-- 7. VERIFICAR invoice_payments
SELECT 
    column_name, 
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'invoice_payments'
    AND column_name = 'id_payment';

-- 8. Si no tiene DEFAULT, ejecutar:
ALTER TABLE public.invoice_payments
    ALTER COLUMN id_payment SET DEFAULT gen_random_uuid();

-- 9. VERIFICAR invoices (por si acaso)
SELECT 
    column_name, 
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'invoices'
    AND column_name = 'id_invoice';

-- 10. Si no tiene DEFAULT, ejecutar:
ALTER TABLE public.invoices
    ALTER COLUMN id_invoice SET DEFAULT gen_random_uuid();

