-- Aggiorna tabella google_places_cache per supportare tutti i dati da API Legacy
-- Aggiunge i campi mancanti per ragione_sociale, comune, e altri dati

-- Aggiungi ragione_sociale se non esiste
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'ragione_sociale'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN ragione_sociale TEXT;
    COMMENT ON COLUMN google_places_cache.ragione_sociale IS 'Ragione sociale del concessionario (nome business da Google Places)';
  END IF;
END $$;

-- Aggiungi comune se non esiste
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'comune'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN comune TEXT;
    COMMENT ON COLUMN google_places_cache.comune IS 'Comune/Città estratta da Google Places (locality)';
  END IF;
END $$;

-- Aggiungi regione se non esiste (già presente in add_regione_recensioni_to_cache.sql ma lo aggiungiamo comunque)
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

-- Aggiungi ultime_5_recensioni se non esiste (già presente in add_regione_recensioni_to_cache.sql ma lo aggiungiamo comunque)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'ultime_5_recensioni'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN ultime_5_recensioni JSONB;
    COMMENT ON COLUMN google_places_cache.ultime_5_recensioni IS 'Array JSON con le ultime 5 recensioni complete da Google Places API Legacy';
  END IF;
END $$;

-- Verifica che foto_urls esista (dovrebbe già esserci)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'foto_urls'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN foto_urls JSONB;
    COMMENT ON COLUMN google_places_cache.foto_urls IS 'Array JSON con le URL delle prime 5 foto del business';
  END IF;
END $$;

-- Verifica che orari_apertura esista (dovrebbe già esserci)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'orari_apertura'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN orari_apertura JSONB;
    COMMENT ON COLUMN google_places_cache.orari_apertura IS 'Orari di apertura del negozio da Google Places (JSON)';
  END IF;
END $$;

-- Verifica che nome_concessionario esista
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'google_places_cache' 
    AND column_name = 'nome_concessionario'
  ) THEN
    ALTER TABLE google_places_cache ADD COLUMN nome_concessionario TEXT;
    COMMENT ON COLUMN google_places_cache.nome_concessionario IS 'Nome del concessionario dalla tabella concessionari (ragione_sociale)';
  END IF;
END $$;
