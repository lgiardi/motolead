-- Testo descrittivo / SEO per la sidebar scheda offerte (admin → scheda pubblica)
-- Esegui nel SQL Editor di Supabase (Dashboard → SQL Editor)

ALTER TABLE moto ADD COLUMN IF NOT EXISTS descrizione_scheda TEXT;

COMMENT ON COLUMN moto.descrizione_scheda IS 'Testo libero 3-4 righe mostrato sotto la gallery nella scheda moto (Confronta offerte)';
