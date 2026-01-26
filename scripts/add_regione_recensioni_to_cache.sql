-- Aggiungi colonna regione alla tabella google_places_cache
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'regione'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN regione TEXT;
    COMMENT ON COLUMN google_places_cache.regione IS 'Regione estratta da Google Places (administrative_area_level_1)';
  END IF;
END $$;

-- Aggiungi colonna ultime_5_recensioni alla tabella google_places_cache
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'ultime_5_recensioni'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN ultime_5_recensioni JSONB;
    COMMENT ON COLUMN google_places_cache.ultime_5_recensioni IS 'Array JSON con le ultime 5 recensioni Google Places (richiede Enterprise + Atmosphere SKU)';
  END IF;
END $$;
