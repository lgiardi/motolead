-- Imposta test_ride = false su TUTTI i record esistenti
-- True solo quando il concessionario lo inserisce esplicitamente dal pannello

-- 1. Azzera tutti i test_ride esistenti (i concessionari li ri-imposteranno manualmente)
UPDATE moto_concessionari SET test_ride = false WHERE test_ride = true;

-- 2. Cambia il default per le nuove righe
ALTER TABLE moto_concessionari 
ALTER COLUMN test_ride SET DEFAULT false;
