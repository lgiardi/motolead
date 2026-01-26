-- Rimuovi il trigger update_concessionari_updated_at dalla tabella concessionari
-- Questo trigger cerca di aggiornare la colonna updated_at che non esiste più

DO $$
BEGIN
    -- Rimuovi il trigger se esiste
    IF EXISTS (
        SELECT 1 
        FROM pg_trigger 
        WHERE tgname = 'update_concessionari_updated_at'
        AND tgrelid = 'public.concessionari'::regclass
    ) THEN
        DROP TRIGGER IF EXISTS update_concessionari_updated_at ON public.concessionari;
        RAISE NOTICE '✅ Trigger update_concessionari_updated_at rimosso con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Trigger update_concessionari_updated_at non trovato';
    END IF;
END $$;
