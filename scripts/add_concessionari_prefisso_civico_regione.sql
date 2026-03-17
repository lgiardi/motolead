-- Aggiunge a concessionari: prefisso_telefono, numero_civico, regione
-- Esegui nel SQL Editor di Supabase (Dashboard -> SQL Editor).

ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS prefisso_telefono TEXT;
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS numero_civico TEXT;
ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS regione TEXT;
