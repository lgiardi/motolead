-- Aggiungi colonna status alla tabella concessionari
-- status character varying(20) null default 'pending'::character varying

DO $$
BEGIN
    -- Aggiungi campo status se non esiste
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'concessionari' 
        AND column_name = 'status'
    ) THEN
        ALTER TABLE concessionari 
        ADD COLUMN status character varying(20) NULL DEFAULT 'pending'::character varying;
        
        RAISE NOTICE '✅ Colonna status aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna status già esistente';
    END IF;
END $$;
