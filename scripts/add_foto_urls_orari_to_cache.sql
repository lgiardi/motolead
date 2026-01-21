-- Aggiungi i campi foto_urls e orari_apertura alla tabella google_places_cache
-- Se i campi non esistono già, vengono aggiunti

-- Aggiungi foto_urls se non esiste
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'foto_urls'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN foto_urls JSONB;
    COMMENT ON COLUMN google_places_cache.foto_urls IS 'Array di URL delle foto Google Places';
  END IF;
END $$;

-- Aggiungi orari_apertura se non esiste
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'orari_apertura'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN orari_apertura JSONB;
    COMMENT ON COLUMN google_places_cache.orari_apertura IS 'Orari di apertura del negozio da Google Places';
  END IF;
END $$;
