-- Rimuove parentesi e contenuto dalla colonna allestimento
-- Esempi: "XSR 700 (2022 - 25)" -> "XSR 700"
--         "Neo's L1e Delivery (2024" -> "Neo's L1e Delivery"
-- Esegui nel SQL Editor di Supabase

UPDATE moto
SET allestimento = trim(regexp_replace(allestimento, '\s*\([^)]*\)?', '', 'g'))
WHERE allestimento ~ '\(';
