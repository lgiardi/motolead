-- Script per eliminare tutte le colonne non essenziali dalla tabella concessionari
-- Mantiene solo: id, email, user_id, marchi_trattati, status, is_attivo
-- ATTENZIONE: Questo script elimina colonne esistenti. Eseguire con cautela!

DO $$
DECLARE
    col_record RECORD;
    essential_cols TEXT[] := ARRAY[
        'id',
        'email',
        'user_id',
        'marchi_trattati',
        'status',
        'is_attivo'
    ];
    col_name TEXT;
    should_drop BOOLEAN;
BEGIN
    -- Itera su tutte le colonne della tabella concessionari
    FOR col_record IN 
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'concessionari'
    LOOP
        col_name := col_record.column_name;
        should_drop := true;
        
        -- Verifica se la colonna è essenziale
        FOREACH col_name IN ARRAY essential_cols
        LOOP
            IF col_record.column_name = col_name THEN
                should_drop := false;
                EXIT;
            END IF;
        END LOOP;
        
        -- Se non è essenziale, eliminala
        IF should_drop THEN
            BEGIN
                EXECUTE format('ALTER TABLE concessionari DROP COLUMN IF EXISTS %I CASCADE', col_record.column_name);
                RAISE NOTICE '✅ Colonna % eliminata', col_record.column_name;
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE '⚠️ Errore eliminando colonna %: %', col_record.column_name, SQLERRM;
            END;
        ELSE
            RAISE NOTICE 'ℹ️ Colonna % mantenuta (essenziale)', col_record.column_name;
        END IF;
    END LOOP;
    
    RAISE NOTICE '✅ Eliminazione colonne non essenziali completata!';
END $$;
