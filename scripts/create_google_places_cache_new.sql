-- Crea NUOVA tabella google_places_cache_legacy completa per dati API Legacy
-- Include TUTTI i campi estratti: ragione_sociale, comune, provincia, regione, orari, foto, recensioni
-- Tabella separata per non interferire con quella esistente

-- Elimina la tabella esistente se presente (ATTENZIONE: cancella tutti i dati!)
DROP TABLE IF EXISTS google_places_cache_legacy CASCADE;

-- Crea la NUOVA tabella con TUTTI i campi
CREATE TABLE google_places_cache_legacy (
  -- ID primario
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign key al concessionario (opzionale per test)
  concessionario_id UUID REFERENCES concessionari(id) ON DELETE CASCADE,
  
  -- Dati identificativi Google Places
  google_place_id TEXT UNIQUE,
  ragione_sociale TEXT NOT NULL, -- Nome business da Google Places (obbligatorio)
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
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indici per performance
CREATE INDEX idx_google_places_cache_legacy_concessionario_id ON google_places_cache_legacy(concessionario_id);
CREATE INDEX idx_google_places_cache_legacy_place_id ON google_places_cache_legacy(google_place_id);
CREATE INDEX idx_google_places_cache_legacy_prossimo_aggiornamento ON google_places_cache_legacy(prossimo_aggiornamento);
CREATE INDEX idx_google_places_cache_legacy_stato ON google_places_cache_legacy(stato);
CREATE INDEX idx_google_places_cache_legacy_regione ON google_places_cache_legacy(regione);
CREATE INDEX idx_google_places_cache_legacy_provincia ON google_places_cache_legacy(provincia);
CREATE INDEX idx_google_places_cache_legacy_comune ON google_places_cache_legacy(comune);
CREATE INDEX idx_google_places_cache_legacy_ragione_sociale ON google_places_cache_legacy(ragione_sociale);

-- Trigger per aggiornare updated_at automaticamente
CREATE OR REPLACE FUNCTION update_google_places_cache_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_google_places_cache_legacy_updated_at
  BEFORE UPDATE ON google_places_cache_legacy
  FOR EACH ROW
  EXECUTE FUNCTION update_google_places_cache_updated_at();

-- Commenti per documentazione
COMMENT ON TABLE google_places_cache_legacy IS 'Cache completa per dati Google Places API Legacy dei concessionari. Include recensioni, foto, orari e tutti i dati geografici.';
COMMENT ON COLUMN google_places_cache_legacy.concessionario_id IS 'ID del concessionario (opzionale, può essere NULL per test)';
COMMENT ON COLUMN google_places_cache_legacy.google_place_id IS 'Place ID univoco da Google Places';
COMMENT ON COLUMN google_places_cache_legacy.ragione_sociale IS 'Ragione sociale/Nome business da Google Places (obbligatorio)';
COMMENT ON COLUMN google_places_cache_legacy.nome_concessionario IS 'Nome dalla tabella concessionari (ragione_sociale)';
COMMENT ON COLUMN google_places_cache_legacy.rating_medio IS 'Voto medio (0-5)';
COMMENT ON COLUMN google_places_cache_legacy.numero_recensioni IS 'Numero totale di recensioni';
COMMENT ON COLUMN google_places_cache_legacy.ultime_5_recensioni IS 'Array JSON con le ultime 5 recensioni complete: [{autore, voto, testo, data, foto_profilo, link_profilo}]';
COMMENT ON COLUMN google_places_cache_legacy.telefono IS 'Telefono del business';
COMMENT ON COLUMN google_places_cache_legacy.sito_web IS 'Sito web del business';
COMMENT ON COLUMN google_places_cache_legacy.indirizzo_completo IS 'Indirizzo completo formattato da Google Places';
COMMENT ON COLUMN google_places_cache_legacy.cap IS 'Codice postale (CAP)';
COMMENT ON COLUMN google_places_cache_legacy.citta IS 'Città/Comune (locality da Google) - usato anche per provincia (invertito)';
COMMENT ON COLUMN google_places_cache_legacy.provincia IS 'Provincia (invertita: prende valore da citta/locality)';
COMMENT ON COLUMN google_places_cache_legacy.comune IS 'Comune (locality da Google Places)';
COMMENT ON COLUMN google_places_cache_legacy.regione IS 'Regione (administrative_area_level_1 da Google)';
COMMENT ON COLUMN google_places_cache_legacy.coordinate_lat IS 'Latitudine GPS';
COMMENT ON COLUMN google_places_cache_legacy.coordinate_lng IS 'Longitudine GPS';
COMMENT ON COLUMN google_places_cache_legacy.foto_urls IS 'Array JSON con URL delle prime 5 foto del business';
COMMENT ON COLUMN google_places_cache_legacy.orari_apertura IS 'Orari di apertura in formato JSON da Google Places';
COMMENT ON COLUMN google_places_cache_legacy.prossimo_aggiornamento IS 'Data del prossimo aggiornamento automatico (default 30 giorni)';
COMMENT ON COLUMN google_places_cache_legacy.stato IS 'Stato: active (trovato), not_found (non trovato su Google), error (errore API)';
