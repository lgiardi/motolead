-- Tabella per cache delle recensioni e dati Google Places
CREATE TABLE IF NOT EXISTS google_places_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concessionario_id UUID NOT NULL UNIQUE REFERENCES concessionari(id) ON DELETE CASCADE,
  
  -- Dati da Google Places
  google_place_id TEXT UNIQUE,
  rating_medio NUMERIC(3, 1),
  numero_recensioni INTEGER DEFAULT 0,
  telefono TEXT,
  email TEXT,
  sito_web TEXT,
  indirizzo_completo TEXT,
  cap TEXT,
  citta TEXT,
  provincia TEXT,
  coordinate_lat NUMERIC(10, 8),
  coordinate_lng NUMERIC(11, 8),
  foto_urls JSONB, -- Array di URL delle foto Google Places
  orari_apertura JSONB, -- Orari di apertura del negozio da Google Places
  
  -- Metadata
  ultimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  prossimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days'),
  stato TEXT DEFAULT 'active' CHECK (stato IN ('active', 'not_found', 'error')),
  errore TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indici per performance
-- NOTA: concessionario_id ha già UNIQUE constraint, quindi l'indice è automatico
CREATE INDEX IF NOT EXISTS idx_google_places_cache_place_id ON google_places_cache(google_place_id);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_prossimo_aggiornamento ON google_places_cache(prossimo_aggiornamento);
CREATE INDEX IF NOT EXISTS idx_google_places_cache_stato ON google_places_cache(stato);

-- Trigger per aggiornare updated_at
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

-- Commenti
COMMENT ON TABLE google_places_cache IS 'Cache per dati e recensioni Google Places dei concessionari';
COMMENT ON COLUMN google_places_cache.prossimo_aggiornamento IS 'Data del prossimo aggiornamento automatico (default 30 giorni)';
COMMENT ON COLUMN google_places_cache.stato IS 'Stato: active (trovato), not_found (non trovato su Google), error (errore API)';
