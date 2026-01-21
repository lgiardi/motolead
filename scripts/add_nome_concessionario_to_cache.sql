-- Aggiungi colonna nome_concessionario alla tabella google_places_cache
ALTER TABLE google_places_cache 
ADD COLUMN IF NOT EXISTS nome_concessionario TEXT;

-- Commento
COMMENT ON COLUMN google_places_cache.nome_concessionario IS 'Nome del concessionario dalla tabella concessionari (ragione_sociale)';
