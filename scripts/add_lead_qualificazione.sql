-- Aggiunge alla tabella lead il campo per le risposte del form di qualificazione (lead broker).
-- Eseguire in Supabase SQL Editor.

ALTER TABLE lead
ADD COLUMN IF NOT EXISTS dati_qualificazione jsonb DEFAULT NULL;

COMMENT ON COLUMN lead.dati_qualificazione IS 'Risposte form qualificazione: interesse, quando_ti_serve, preferenza_disponibilita, test_ride';
