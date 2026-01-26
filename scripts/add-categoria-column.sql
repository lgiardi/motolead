-- Aggiungi colonna categoria alla tabella google_places_cache_legacy
ALTER TABLE public.google_places_cache_legacy 
ADD COLUMN IF NOT EXISTS categoria text;

-- Crea indice per ricerche per categoria
CREATE INDEX IF NOT EXISTS idx_google_places_cache_legacy_categoria 
ON public.google_places_cache_legacy(categoria);
