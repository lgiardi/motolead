-- Aggiunge marche_selezionate alla tabella concessionari (rivenditore selezionato per una marca, es. Honda)
-- Esegui nel SQL Editor di Supabase (Dashboard → SQL Editor).
-- Uso: marche_ufficiali = marchi per cui è ufficiale; marche_selezionate = marchi per cui è rivenditore selezionato.

ALTER TABLE concessionari ADD COLUMN IF NOT EXISTS marche_selezionate JSONB DEFAULT '[]'::jsonb;
