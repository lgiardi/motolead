-- Collega google_places_cache_legacy ai concessionari tramite ragione_sociale
-- Aggiorna solo i record non ancora collegati

UPDATE public.google_places_cache_legacy AS g
SET concessionario_id = c.id
FROM public.concessionari AS c
WHERE g.concessionario_id IS NULL
  AND g.ragione_sociale IS NOT NULL
  AND c.ragione_sociale IS NOT NULL
  AND lower(trim(g.ragione_sociale)) = lower(trim(c.ragione_sociale));

-- Verifica rapida: quanti record sono collegati
SELECT
  COUNT(*) AS totale_cache,
  COUNT(concessionario_id) AS collegati
FROM public.google_places_cache_legacy;
