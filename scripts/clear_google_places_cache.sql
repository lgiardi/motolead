-- Svuota la tabella google_places_cache
DELETE FROM google_places_cache;

-- Verifica che sia vuota
SELECT COUNT(*) as records_rimasti FROM google_places_cache;
