-- Sostituisce GASGAS con Honda nella colonna marche_ufficiali
-- Eseguire in Supabase SQL Editor

UPDATE concessionari
SET marche_ufficiali = '["Honda"]'::jsonb
WHERE marche_ufficiali = '["GASGAS"]'::jsonb
   OR marche_ufficiali @> '["GASGAS"]'::jsonb;
