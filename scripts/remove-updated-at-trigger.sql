-- ============================================
-- Rimuovi Trigger update_concessionari_updated_at
-- ============================================
-- La colonna updated_at non esiste più nella tabella concessionari
-- ma il trigger sta ancora cercando di aggiornarla, causando errori
-- ============================================

-- Rimuovi il trigger se esiste
DROP TRIGGER IF EXISTS update_concessionari_updated_at ON public.concessionari;

-- Verifica che il trigger sia stato rimosso
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_trigger 
        WHERE tgname = 'update_concessionari_updated_at'
        AND tgrelid = 'public.concessionari'::regclass
    ) THEN
        RAISE NOTICE '✅ Trigger update_concessionari_updated_at rimosso con successo';
    ELSE
        RAISE NOTICE '⚠️ Trigger ancora presente';
    END IF;
END $$;
