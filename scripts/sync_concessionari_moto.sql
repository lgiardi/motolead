-- Script SQL per collegare TUTTI i concessionari alle loro moto in base alle marche selezionate
-- Eseguire questo script direttamente su Supabase SQL Editor
-- 
-- IMPORTANTE: Eseguire PRIMA add_selezionata_manualmente_column.sql per aggiungere la colonna mancante

-- 1. Crea una funzione temporanea per sincronizzare un concessionario
DO $$
DECLARE
    conc_record RECORD;
    moto_record RECORD;
    marca_norm TEXT;
    marche_array TEXT[];
    link_count INTEGER := 0;
BEGIN
    -- Per ogni concessionario con marche selezionate
    FOR conc_record IN 
        SELECT id, marchi_trattati 
        FROM concessionari 
        WHERE marchi_trattati IS NOT NULL 
        AND array_length(marchi_trattati, 1) > 0
    LOOP
        -- Normalizza le marche (lowercase, trim)
        marche_array := ARRAY[]::TEXT[];
        FOREACH marca_norm IN ARRAY conc_record.marchi_trattati
        LOOP
            marche_array := array_append(marche_array, LOWER(TRIM(marca_norm)));
        END LOOP;
        
        -- Per ogni moto disponibile
        FOR moto_record IN 
            SELECT id, marca 
            FROM moto 
            WHERE is_disponibile = true
            AND LOWER(TRIM(marca)) = ANY(marche_array)
        LOOP
            -- Inserisci collegamento solo se non esiste già
            INSERT INTO moto_concessionari (
                moto_id,
                concessionario_id,
                disponibile,
                prezzo_speciale,
                quantita,
                colore,
                promozioni,
                foto_principale,
                foto_gallery,
                note,
                selezionata_manualmente
            )
            SELECT 
                moto_record.id::TEXT,
                conc_record.id,
                true,
                NULL,
                1,
                NULL,
                NULL,
                NULL,
                NULL,
                NULL,
                false
            WHERE NOT EXISTS (
                SELECT 1 
                FROM moto_concessionari 
                WHERE moto_id = moto_record.id::TEXT 
                AND concessionario_id = conc_record.id
            );
            
            -- Conta i collegamenti creati
            IF FOUND THEN
                link_count := link_count + 1;
            END IF;
        END LOOP;
        
        RAISE NOTICE 'Concessionario %: collegati moto', conc_record.id;
    END LOOP;
    
    RAISE NOTICE 'Totale collegamenti creati: %', link_count;
END $$;

-- 2. Verifica i risultati
SELECT 
    c.id as concessionario_id,
    c.nome as concessionario_nome,
    COUNT(DISTINCT mc.moto_id) as moto_collegate,
    array_length(c.marchi_trattati, 1) as marche_selezionate
FROM concessionari c
LEFT JOIN moto_concessionari mc ON mc.concessionario_id = c.id AND mc.selezionata_manualmente = false
WHERE c.marchi_trattati IS NOT NULL
GROUP BY c.id, c.nome, c.marchi_trattati
ORDER BY moto_collegate DESC;
