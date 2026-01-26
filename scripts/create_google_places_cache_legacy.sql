-- Crea tabella google_places_cache completa per dati API Legacy
-- Include tutti i campi estratti: ragione_sociale, comune, provincia, regione, orari, foto, recensioni

-- Elimina la tabella se esiste (ATTENZIONE: questo cancella tutti i dati!)
-- DROP TABLE IF EXISTS google_places_cache CASCADE;

-- Crea la tabella con tutti i campi
CREATE TABLE IF NOT EXISTS google_places_cache (
  -- ID primario
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign key al concessionario (opzionale per test)
  concessionario_id UUID REFERENCES concessionari(id) ON DELETE CASCADE,
  
  -- Dati identificativi Google Places
  google_place_id TEXT UNIQUE,
  ragione_sociale TEXT, -- Nome business da Google Places
  nome_concessionario TEXT, -- Nome dalla tabella concessionari
  
  -- Rating e recensioni
  rating_medio NUMERIC(3, 1), -- Voto medio (es: 4.4)
  numero_recensioni INTEGER DEFAULT 0, -- Numero totale recensioni
  ultime_5_recensioni JSONB, -- Array JSON con le ultime 5 recensioni complete
  
  -- Contatti
  telefono TEXT,
  sito_web TEXT,
  
  -- Indirizzo completo
  indirizzo_completo TEXT,
  cap TEXT,
  
  -- Dati geografici (con inversione provincia/comune)
  citta TEXT, -- Questo è il comune (locality da Google)
  provincia TEXT, -- Questo è invertito (prende valore da citta/locality)
  comune TEXT, -- Comune (locality da Google)
  regione TEXT, -- Regione (administrative_area_level_1)
  
  -- Coordinate GPS
  coordinate_lat NUMERIC(10, 8),
  coordinate_lng NUMERIC(11, 8),
  
  -- Foto e orari
  foto_urls JSONB, -- Array JSON con URL delle prime 5 foto
  orari_apertura JSONB, -- Orari di apertura (JSON da Google Places)
  
  -- Metadata
  ultimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  prossimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'),
  stato TEXT DEFAULT 'active' CHECK (stato IN ('active', 'not_found', 'error')),
  errore TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraint: almeno uno tra concessionario_id o google_place_id deve essere presente
  CONSTRAINT check_reference CHECK (
    concessionario_id IS NOT NULL OR google_place_id IS NOT NULL
  )
);

-- Indici per performance
CREATE INDEX IF NOT EXISTS idx_google_places_cache_concessionario_id ON google_places_cache(concessionario_id);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_place_id ON google_places_cache(google_place_id);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_prossimo_aggiornamento ON google_places_cache(prossimo_aggiornamento);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_stato ON google_places_cache(stato);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_regione ON google_places_cache(regione);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_provincia ON google_places_cache(provincia);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_comune ON google_places_cache(comune);

-- Trigger per aggiornare updated_at automaticamente
CREATE OR REPLACE FUNCTION update_google_places_cache_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_google_places_cache_updated_at
  BEFORE UPDATE ON google_places_cache
  FOR EACH ROW
  EXECUTE FUNCTION update_google_places_cache_updated_at();

-- Commenti per documentazione
COMMENT ON TABLE google_places_cache IS 'Cache completa per dati Google Places API Legacy dei concessionari. Include recensioni, foto, orari e tutti i dati geografici.';
COMMENT ON COLUMN google_places_cache.concessionario_id IS 'ID del concessionario (opzionale, può essere NULL per test)';
COMMENT ON COLUMN google_places_cache.google_place_id IS 'Place ID univoco da Google Places';
COMMENT ON COLUMN google_places_cache.ragione_sociale IS 'Ragione sociale/Nome business da Google Places';
COMMENT ON COLUMN google_places_cache.nome_concessionario IS 'Nome dalla tabella concessionari (ragione_sociale)';
COMMENT ON COLUMN google_places_cache.rating_medio IS 'Voto medio (0-5)';
COMMENT ON COLUMN google_places_cache.numero_recensioni IS 'Numero totale di recensioni';
COMMENT ON COLUMN google_places_cache.ultime_5_recensioni IS 'Array JSON con le ultime 5 recensioni complete: [{autore, voto, testo, data, foto_profilo, link_profilo}]';
COMMENT ON COLUMN google_places_cache.citta IS 'Città/Comune (locality da Google) - usato anche per provincia (invertito)';
COMMENT ON COLUMN google_places_cache.provincia IS 'Provincia (invertita: prende valore da citta/locality)';
COMMENT ON COLUMN google_places_cache.comune IS 'Comune (locality da Google Places)';
COMMENT ON COLUMN google_places_cache.regione IS 'Regione (administrative_area_level_1 da Google)';
COMMENT ON COLUMN google_places_cache.foto_urls IS 'Array JSON con URL delle prime 5 foto del business';
COMMENT ON COLUMN google_places_cache.orari_apertura IS 'Orari di apertura in formato JSON da Google Places';
COMMENT ON COLUMN google_places_cache.prossimo_aggiornamento IS 'Data del prossimo aggiornamento automatico (default 30 giorni)';
COMMENT ON COLUMN google_places_cache.stato IS 'Stato: active (trovato), not_found (non trovato su Google), error (errore API)';
