-- Script per aggiungere i nuovi campi alla tabella moto_concessionari
-- Stati: in_pronta_consegna, in_arrivo (con data_arrivo), ordinabili (default)
-- Campo km_zero (boolean)
-- Campo colori (array JSONB per selezione multipla)

DO $$
BEGIN
    -- 1. Aggiungi campo stato_consegna (TEXT)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'stato_consegna'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN stato_consegna TEXT DEFAULT 'ordinabili';
        
        RAISE NOTICE '✅ Colonna stato_consegna aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna stato_consegna già esistente';
    END IF;

    -- 2. Aggiungi campo data_arrivo (DATE) per lo stato "in_arrivo"
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'data_arrivo'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN data_arrivo DATE;
        
        RAISE NOTICE '✅ Colonna data_arrivo aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna data_arrivo già esistente';
    END IF;

    -- 3. Aggiungi campo km_zero (BOOLEAN)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'km_zero'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN km_zero BOOLEAN DEFAULT false;
        
        RAISE NOTICE '✅ Colonna km_zero aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna km_zero già esistente';
    END IF;

    -- 4. Aggiungi campo colori (JSONB array) per selezione multipla colori
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'colori'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN colori JSONB DEFAULT '[]'::jsonb;
        
        RAISE NOTICE '✅ Colonna colori aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna colori già esistente';
    END IF;

    -- 5. Migra i dati esistenti: se colore esiste, copialo in colori come array
    UPDATE moto_concessionari
    SET colori = CASE 
        WHEN colore IS NOT NULL AND colore != '' THEN jsonb_build_array(colore)
        ELSE '[]'::jsonb
    END
    WHERE colori IS NULL OR colori = '[]'::jsonb;

    RAISE NOTICE '✅ Migrazione dati colore -> colori completata';

    -- 6. Aggiungi constraint per validare stato_consegna
    -- (opzionale, ma utile per garantire valori validi)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_name = 'moto_concessionari' 
        AND constraint_name = 'check_stato_consegna'
    ) THEN
        ALTER TABLE moto_concessionari
        ADD CONSTRAINT check_stato_consegna 
        CHECK (stato_consegna IN ('in_pronta_consegna', 'in_arrivo', 'ordinabili') OR stato_consegna IS NULL);
        
        RAISE NOTICE '✅ Constraint check_stato_consegna aggiunto';
    ELSE
        RAISE NOTICE 'ℹ️ Constraint check_stato_consegna già esistente';
    END IF;

END $$;

-- Verifica i risultati
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'moto_concessionari'
AND column_name IN ('stato_consegna', 'data_arrivo', 'km_zero', 'colori')
ORDER BY column_name;
