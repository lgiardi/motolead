-- Script SQL per aggiungere la colonna selezionata_manualmente alla tabella moto_concessionari
-- Eseguire questo script PRIMA di eseguire sync_concessionari_moto.sql

-- 1. Aggiungi la colonna selezionata_manualmente (se non esiste già)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'selezionata_manualmente'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN selezionata_manualmente BOOLEAN DEFAULT false;
        
        RAISE NOTICE 'Colonna selezionata_manualmente aggiunta con successo';
    ELSE
        RAISE NOTICE 'Colonna selezionata_manualmente già esistente';
    END IF;
END $$;

-- 2. Imposta il valore di default per i record esistenti
-- Se un record ha dati personalizzati (prezzo_speciale, note, foto, ecc.), probabilmente è stato aggiunto manualmente
UPDATE moto_concessionari
SET selezionata_manualmente = true
WHERE (
    prezzo_speciale IS NOT NULL 
    OR note IS NOT NULL 
    OR foto_principale IS NOT NULL 
    OR foto_gallery IS NOT NULL
    OR colore IS NOT NULL
    OR promozioni IS NOT NULL
)
AND selezionata_manualmente IS NULL;

-- 3. Imposta false per tutti gli altri (collegamenti automatici)
UPDATE moto_concessionari
SET selezionata_manualmente = false
WHERE selezionata_manualmente IS NULL;

-- 4. Verifica il risultato
SELECT 
    selezionata_manualmente,
    COUNT(*) as totale
FROM moto_concessionari
GROUP BY selezionata_manualmente;
