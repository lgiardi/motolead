-- Aggiunge la colonna marche_ufficiali alla tabella concessionari.
-- Array JSON di marchi per cui il concessionario è ufficiale (es. ["Honda","Yamaha"]).
-- Se la moto non è in questo array → rivenditore per quel marchio.
-- Eseguire in Supabase SQL Editor.

-- 1. Crea la colonna
ALTER TABLE concessionari
ADD COLUMN IF NOT EXISTS marche_ufficiali jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN concessionari.marche_ufficiali IS 'Marchi per cui il concessionario è ufficiale. Se la moto non è in questo array = rivenditore per quel marchio.';

-- 2. Popola con 1 marca casuale dalla tabella marche - solo concessionari di Genova
UPDATE concessionari c
SET marche_ufficiali = (
  SELECT jsonb_build_array((SELECT marca FROM marche ORDER BY random() LIMIT 1))
)
WHERE c.citta ILIKE 'genova';
