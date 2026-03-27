-- Script para corregir el problema de id_company en la tabla companies
-- Este script agrega el DEFAULT gen_random_uuid() que falta en producción

-- Paso 1: Habilitar la extensión pgcrypto si no está habilitada
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Paso 2: Agregar el DEFAULT gen_random_uuid() a la columna id_company
-- Solo si no tiene DEFAULT ya configurado
DO $$
BEGIN
    -- Verificar si la columna ya tiene un DEFAULT
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'companies' 
            AND column_name = 'id_company' 
            AND column_default IS NOT NULL
    ) THEN
        -- Agregar el DEFAULT
        ALTER TABLE companies 
        ALTER COLUMN id_company 
        SET DEFAULT gen_random_uuid();
        
        RAISE NOTICE 'DEFAULT gen_random_uuid() agregado a id_company en companies';
    ELSE
        RAISE NOTICE 'La columna id_company ya tiene un DEFAULT configurado';
    END IF;
END $$;

-- Verificar el resultado
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'companies' 
    AND column_name = 'id_company';

