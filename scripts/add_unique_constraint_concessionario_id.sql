-- Aggiungi constraint UNIQUE su concessionario_id per permettere l'upsert
-- Questo è necessario per l'operazione upsert con onConflict

DO $$ 
BEGIN
  -- Verifica se il constraint esiste già
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'google_places_cache_concessionario_id_key'
    AND conrelid = 'google_places_cache'::regclass
  ) THEN
    -- Aggiungi constraint UNIQUE su concessionario_id
    ALTER TABLE google_places_cache 
    ADD CONSTRAINT google_places_cache_concessionario_id_key 
    UNIQUE (concessionario_id);
    
    RAISE NOTICE 'Constraint UNIQUE aggiunto su concessionario_id';
  ELSE
    RAISE NOTICE 'Constraint UNIQUE su concessionario_id già esistente';
  END IF;
END $$;
