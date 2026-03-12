-- Aggiorna logo_marca nella tabella marche: nuovo path cdn.prontomoto.it/brand/
-- Mantiene il filename (con estensione) dalle URL attuali

UPDATE marche
SET logo_marca = 'https://cdn.prontomoto.it/brand/' || regexp_replace(logo_marca, '^.*/', '')
WHERE logo_marca IS NOT NULL
  AND logo_marca != '';
