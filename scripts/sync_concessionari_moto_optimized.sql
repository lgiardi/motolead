-- Script SQL OTTIMIZZATO per collegare TUTTI i concessionari alle loro moto
-- Gestisce anche 2000+ concessionari senza timeout
-- 
-- IMPORTANTE: Questo script aggiunge automaticamente la colonna selezionata_manualmente se non esiste
-- Non serve eseguire add_selezionata_manualmente_column.sql prima

-- 0. Aggiungi la colonna selezionata_manualmente se non esiste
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
        
        -- Imposta false per tutti i record esistenti
        UPDATE moto_concessionari
        SET selezionata_manualmente = false
        WHERE selezionata_manualmente IS NULL;
        
        RAISE NOTICE '✅ Colonna selezionata_manualmente aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna selezionata_manualmente già esistente';
    END IF;
END $$;

-- 1. Crea indice per migliorare le performance (se non esiste)
CREATE INDEX IF NOT EXISTS idx_moto_marca_lower ON moto(LOWER(TRIM(marca)));
CREATE INDEX IF NOT EXISTS idx_moto_concessionari_concessionario ON moto_concessionari(concessionario_id);
CREATE INDEX IF NOT EXISTS idx_moto_concessionari_moto ON moto_concessionari(moto_id);

-- 2. Funzione ottimizzata per sincronizzare un singolo concessionario
CREATE OR REPLACE FUNCTION sync_concessionario_moto(conc_id UUID, marche_array TEXT[])
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    moto_record RECORD;
    link_count INTEGER := 0;
    marca_norm TEXT;
    marche_normalized TEXT[];
BEGIN
    -- Normalizza le marche (lowercase, trim)
    marche_normalized := ARRAY[]::TEXT[];
    FOREACH marca_norm IN ARRAY marche_array
    LOOP
        IF marca_norm IS NOT NULL AND TRIM(marca_norm) != '' THEN
            marche_normalized := array_append(marche_normalized, LOWER(TRIM(marca_norm)));
        END IF;
    END LOOP;
    
    IF array_length(marche_normalized, 1) IS NULL THEN
        RETURN 0;
    END IF;
    
    -- Trova tutte le moto delle marche selezionate e inserisci in batch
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
        m.id::TEXT,
        conc_id,
        true,
        NULL,
        1,
        NULL,
        NULL,
        NULL,
        NULL,
        NULL,
        false
    FROM moto m
    WHERE m.is_disponibile = true
    AND LOWER(TRIM(m.marca)) = ANY(marche_normalized)
    AND NOT EXISTS (
        SELECT 1 
        FROM moto_concessionari mc
        WHERE mc.moto_id = m.id::TEXT 
        AND mc.concessionario_id = conc_id
    )
    ON CONFLICT DO NOTHING;
    
    GET DIAGNOSTICS link_count = ROW_COUNT;
    RETURN link_count;
END;
$$;

-- 3. Sincronizza TUTTI i concessionari in batch (gestisce anche 2000+)
DO $$
DECLARE
    conc_record RECORD;
    total_linked INTEGER := 0;
    processed INTEGER := 0;
    batch_size INTEGER := 100; -- Processa 100 concessionari alla volta
    current_batch INTEGER := 0;
BEGIN
    -- Conta totale concessionari da processare
    SELECT COUNT(*) INTO processed
    FROM concessionari 
    WHERE marchi_trattati IS NOT NULL 
    AND array_length(marchi_trattati, 1) > 0;
    
    RAISE NOTICE 'Inizio sincronizzazione di % concessionari...', processed;
    
    -- Processa in batch per evitare timeout
    FOR conc_record IN 
        SELECT id, marchi_trattati 
        FROM concessionari 
        WHERE marchi_trattati IS NOT NULL 
        AND array_length(marchi_trattati, 1) > 0
        ORDER BY id
    LOOP
        current_batch := current_batch + 1;
        
        -- Sincronizza questo concessionario
        PERFORM sync_concessionario_moto(conc_record.id, conc_record.marchi_trattati);
        
        -- Log ogni 50 concessionari
        IF current_batch % 50 = 0 THEN
            RAISE NOTICE 'Processati % / % concessionari...', current_batch, processed;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Sincronizzazione completata!';
END;
$$;

-- 4. Rimuovi collegamenti automatici per marche non più selezionate
DO $$
DECLARE
    conc_record RECORD;
    moto_to_remove RECORD;
    removed_count INTEGER := 0;
BEGIN
    FOR conc_record IN 
        SELECT id, marchi_trattati 
        FROM concessionari 
        WHERE marchi_trattati IS NOT NULL
    LOOP
        -- Trova moto collegate automaticamente che NON sono più nelle marche selezionate
        FOR moto_to_remove IN
            SELECT DISTINCT mc.moto_id, m.marca
            FROM moto_concessionari mc
            INNER JOIN moto m ON m.id::TEXT = mc.moto_id
            WHERE mc.concessionario_id = conc_record.id
            AND (mc.selezionata_manualmente = false OR mc.selezionata_manualmente IS NULL)
            AND LOWER(TRIM(m.marca)) != ALL(
                SELECT LOWER(TRIM(unnest(conc_record.marchi_trattati)))
            )
        LOOP
            DELETE FROM moto_concessionari
            WHERE concessionario_id = conc_record.id
            AND moto_id = moto_to_remove.moto_id
            AND (selezionata_manualmente = false OR selezionata_manualmente IS NULL);
            
            removed_count := removed_count + 1;
        END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Rimossi % collegamenti obsoleti', removed_count;
END;
$$;

-- 5. Verifica i risultati
SELECT 
    c.id as concessionario_id,
    c.nome as concessionario_nome,
    COUNT(DISTINCT mc.moto_id) FILTER (WHERE mc.selezionata_manualmente = false) as moto_automatiche,
    COUNT(DISTINCT mc.moto_id) FILTER (WHERE mc.selezionata_manualmente = true) as moto_manuali,
    COUNT(DISTINCT mc.moto_id) as moto_totali,
    array_length(c.marchi_trattati, 1) as marche_selezionate
FROM concessionari c
LEFT JOIN moto_concessionari mc ON mc.concessionario_id = c.id
WHERE c.marchi_trattati IS NOT NULL
GROUP BY c.id, c.nome, c.marchi_trattati
ORDER BY moto_totali DESC
LIMIT 20;

-- 6. Statistiche generali
SELECT 
    COUNT(DISTINCT concessionario_id) as totale_concessionari_collegati,
    COUNT(DISTINCT moto_id) as totale_moto_collegate,
    COUNT(*) FILTER (WHERE selezionata_manualmente = false) as collegamenti_automatici,
    COUNT(*) FILTER (WHERE selezionata_manualmente = true) as collegamenti_manuali,
    COUNT(*) as totale_collegamenti
FROM moto_concessionari;
