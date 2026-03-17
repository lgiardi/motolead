-- Evita troncamenti nella tabella marche: converte colonne testo in TEXT
-- Esegui nel SQL Editor di Supabase (Dashboard → SQL Editor).
-- Le colonne VARCHAR(n) con n piccolo troncano i valori; TEXT non ha limite.

ALTER TABLE marche ALTER COLUMN marca TYPE TEXT USING (marca::TEXT);
ALTER TABLE marche ALTER COLUMN nome TYPE TEXT USING (nome::TEXT);
ALTER TABLE marche ALTER COLUMN logo_marca TYPE TEXT USING (logo_marca::TEXT);
ALTER TABLE marche ALTER COLUMN logo_url TYPE TEXT USING (logo_url::TEXT);
