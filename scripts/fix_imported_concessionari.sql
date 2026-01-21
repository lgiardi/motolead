-- Script SQL per sistemare i concessionari importati dal CSV
-- Eseguire questo script direttamente su Supabase SQL Editor DOPO l'importazione

-- 1. Aggiorna lo status da 'pending' a 'active' per tutti i concessionari importati
-- (o solo quelli che hanno marchi_trattati e citta)
UPDATE concessionari
SET status = 'active'
WHERE status = 'pending'
AND (
    (marchi_trattati IS NOT NULL AND array_length(marchi_trattati, 1) > 0)
    OR citta IS NOT NULL
);

-- 2. Verifica e normalizza i marchi_trattati se sono stringhe JSON invece di array
-- Se marchi_trattati è una stringa JSON (come "[""Honda"",""Yamaha""]"), convertila in array PostgreSQL
DO $$
DECLARE
    conc_record RECORD;
    marche_string TEXT;
    marche_array TEXT[];
BEGIN
    -- Prima verifica se ci sono record con marchi_trattati come stringa
    FOR conc_record IN 
        SELECT id, marchi_trattati::TEXT as marche_text
        FROM concessionari
        WHERE marchi_trattati IS NOT NULL
    LOOP
        BEGIN
            marche_string := conc_record.marche_text;
            
            -- Se inizia con [ e finisce con ], è probabilmente una stringa JSON
            IF marche_string LIKE '[%]' THEN
                -- Rimuovi le virgolette doppie e converti in array PostgreSQL
                -- Esempio: "[""Honda"",""Yamaha""]" -> ARRAY['Honda','Yamaha']
                marche_string := REPLACE(marche_string, '""', '''');
                marche_string := REPLACE(marche_string, '[', '{');
                marche_string := REPLACE(marche_string, ']', '}');
                
                -- Esegui il cast a array
                EXECUTE format('UPDATE concessionari SET marchi_trattati = %s::TEXT[] WHERE id = %L', 
                    marche_string, conc_record.id);
                    
                RAISE NOTICE 'Convertito marchi_trattati per concessionario %', conc_record.id;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            -- Se fallisce, lascia come è
            RAISE NOTICE 'Errore nel parsing marchi_trattati per concessionario %: %', conc_record.id, SQLERRM;
        END;
    END LOOP;
END $$;

-- 3. Verifica i risultati
SELECT 
    status,
    COUNT(*) as totale,
    COUNT(*) FILTER (WHERE marchi_trattati IS NOT NULL AND array_length(marchi_trattati, 1) > 0) as con_marche,
    COUNT(*) FILTER (WHERE citta IS NOT NULL AND citta != '') as con_citta,
    COUNT(*) FILTER (WHERE status = 'active' AND marchi_trattati IS NOT NULL AND array_length(marchi_trattati, 1) > 0 AND citta IS NOT NULL AND citta != '') as pronti_per_sync
FROM concessionari
GROUP BY status
ORDER BY status;

-- 4. Mostra tutti i concessionari pronti per la sincronizzazione
SELECT 
    id,
    nome,
    citta,
    status,
    marchi_trattati,
    array_length(marchi_trattati, 1) as num_marche
FROM concessionari
WHERE status = 'active'
AND marchi_trattati IS NOT NULL 
AND array_length(marchi_trattati, 1) > 0
AND citta IS NOT NULL 
AND citta != ''
ORDER BY nome;
