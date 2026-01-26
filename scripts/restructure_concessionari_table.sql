-- Script per ristrutturare la tabella concessionari
-- Elimina tutte le colonne non essenziali e aggiunge colonne da Google Places API Legacy
-- ATTENZIONE: Questo script elimina colonne esistenti. Eseguire con cautela!

-- ============================================================================
-- STEP 1: Aggiungi tutte le colonne Google Places (se non esistono già)
-- ============================================================================

DO $$
BEGIN
    -- Dati identificativi Google Places
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'google_place_id') THEN
        ALTER TABLE concessionari ADD COLUMN google_place_id TEXT;
        RAISE NOTICE '✅ Colonna google_place_id aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'ragione_sociale') THEN
        ALTER TABLE concessionari ADD COLUMN ragione_sociale TEXT;
        RAISE NOTICE '✅ Colonna ragione_sociale aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'nome_concessionario') THEN
        ALTER TABLE concessionari ADD COLUMN nome_concessionario TEXT;
        RAISE NOTICE '✅ Colonna nome_concessionario aggiunta';
    END IF;
    
    -- Rating e recensioni
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'rating_medio') THEN
        ALTER TABLE concessionari ADD COLUMN rating_medio NUMERIC(3, 1);
        RAISE NOTICE '✅ Colonna rating_medio aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'numero_recensioni') THEN
        ALTER TABLE concessionari ADD COLUMN numero_recensioni INTEGER DEFAULT 0;
        RAISE NOTICE '✅ Colonna numero_recensioni aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'ultime_5_recensioni') THEN
        ALTER TABLE concessionari ADD COLUMN ultime_5_recensioni JSONB;
        RAISE NOTICE '✅ Colonna ultime_5_recensioni aggiunta';
    END IF;
    
    -- Contatti
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'telefono') THEN
        ALTER TABLE concessionari ADD COLUMN telefono TEXT;
        RAISE NOTICE '✅ Colonna telefono aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'sito_web') THEN
        ALTER TABLE concessionari ADD COLUMN sito_web TEXT;
        RAISE NOTICE '✅ Colonna sito_web aggiunta';
    END IF;
    
    -- Indirizzo completo
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'indirizzo_completo') THEN
        ALTER TABLE concessionari ADD COLUMN indirizzo_completo TEXT;
        RAISE NOTICE '✅ Colonna indirizzo_completo aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'cap') THEN
        ALTER TABLE concessionari ADD COLUMN cap TEXT;
        RAISE NOTICE '✅ Colonna cap aggiunta';
    END IF;
    
    -- Dati geografici
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'citta') THEN
        ALTER TABLE concessionari ADD COLUMN citta TEXT;
        RAISE NOTICE '✅ Colonna citta aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'provincia') THEN
        ALTER TABLE concessionari ADD COLUMN provincia TEXT;
        RAISE NOTICE '✅ Colonna provincia aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'comune') THEN
        ALTER TABLE concessionari ADD COLUMN comune TEXT;
        RAISE NOTICE '✅ Colonna comune aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'regione') THEN
        ALTER TABLE concessionari ADD COLUMN regione TEXT;
        RAISE NOTICE '✅ Colonna regione aggiunta';
    END IF;
    
    -- Coordinate GPS
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'coordinate_lat') THEN
        ALTER TABLE concessionari ADD COLUMN coordinate_lat NUMERIC(10, 8);
        RAISE NOTICE '✅ Colonna coordinate_lat aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'coordinate_lng') THEN
        ALTER TABLE concessionari ADD COLUMN coordinate_lng NUMERIC(11, 8);
        RAISE NOTICE '✅ Colonna coordinate_lng aggiunta';
    END IF;
    
    -- Foto e orari
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'foto_urls') THEN
        ALTER TABLE concessionari ADD COLUMN foto_urls JSONB;
        RAISE NOTICE '✅ Colonna foto_urls aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'orari_apertura') THEN
        ALTER TABLE concessionari ADD COLUMN orari_apertura JSONB;
        RAISE NOTICE '✅ Colonna orari_apertura aggiunta';
    END IF;
    
    -- Metadata Google Places
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'ultimo_aggiornamento') THEN
        ALTER TABLE concessionari ADD COLUMN ultimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Colonna ultimo_aggiornamento aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'prossimo_aggiornamento') THEN
        ALTER TABLE concessionari ADD COLUMN prossimo_aggiornamento TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '30 days');
        RAISE NOTICE '✅ Colonna prossimo_aggiornamento aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'stato') THEN
        ALTER TABLE concessionari ADD COLUMN stato TEXT DEFAULT 'active' CHECK (stato IN ('active', 'not_found', 'error'));
        RAISE NOTICE '✅ Colonna stato aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'errore') THEN
        ALTER TABLE concessionari ADD COLUMN errore TEXT;
        RAISE NOTICE '✅ Colonna errore aggiunta';
    END IF;
    
    -- Timestamps
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'created_at') THEN
        ALTER TABLE concessionari ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Colonna created_at aggiunta';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'updated_at') THEN
        ALTER TABLE concessionari ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Colonna updated_at aggiunta';
    END IF;
END $$;

-- ============================================================================
-- STEP 2: Elimina colonne non essenziali (mantieni solo: id, email, user_id, marchi_trattati, status, is_attivo)
-- ============================================================================
-- ATTENZIONE: Questo elimina colonne esistenti. Verifica prima che non ci siano dati importanti!

DO $$
DECLARE
    col_name TEXT;
    cols_to_drop TEXT[] := ARRAY[
        -- Dati indirizzo (ora gestiti da Google Places)
        'nome', 'via', 
        -- Dati business (ora in Google Places)
        'partita_iva', 'pec', 'descrizione', 'anno_fondazione', 'dimensione',
        'tipo_concessionario', 'specializzazione', 
        -- Social media
        'facebook', 'instagram', 'youtube', 'video_presentazione',
        -- Subscription (se non servono più)
        'subscription_plan', 'subscription_status',
        -- Altri campi
        'servizi', 'data_iscrizione', 'slug'
        -- NOTA: 'telefono', 'citta', 'provincia', 'regione', 'cap' vengono mantenute 
        -- perché ora sono popolate da Google Places, ma se esistevano prima vengono eliminate
        -- e poi riaggiunte sopra con i nuovi valori da Google Places
    ];
BEGIN
    FOREACH col_name IN ARRAY cols_to_drop
    LOOP
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = col_name) THEN
            BEGIN
                EXECUTE format('ALTER TABLE concessionari DROP COLUMN IF EXISTS %I', col_name);
                RAISE NOTICE '✅ Colonna % eliminata', col_name;
            EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE '⚠️ Errore eliminando colonna %: %', col_name, SQLERRM;
            END;
        END IF;
    END LOOP;
    
    -- Elimina anche le vecchie colonne di indirizzo se esistono (verranno riaggiunte sopra con dati Google Places)
    -- Ma solo se non sono già state aggiunte sopra
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'telefono' 
               AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'concessionari' AND column_name = 'google_place_id')) THEN
        -- Se google_place_id non esiste ancora, significa che le colonne Google Places non sono state aggiunte
        -- Quindi non eliminiamo ancora telefono, citta, etc. perché potrebbero essere le uniche versioni esistenti
        RAISE NOTICE 'ℹ️ Colonne Google Places non ancora aggiunte, mantengo colonne indirizzo esistenti';
    END IF;
END $$;

-- ============================================================================
-- STEP 3: Aggiungi constraint UNIQUE su google_place_id
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_name = 'concessionari' 
        AND constraint_name = 'concessionari_google_place_id_key'
    ) THEN
        ALTER TABLE concessionari ADD CONSTRAINT concessionari_google_place_id_key UNIQUE (google_place_id);
        RAISE NOTICE '✅ Constraint UNIQUE su google_place_id aggiunto';
    END IF;
END $$;

-- ============================================================================
-- STEP 4: Crea indici per performance
-- ============================================================================

-- Indice su google_place_id (già UNIQUE, ma creiamo anche un indice normale per ricerche)
CREATE INDEX IF NOT EXISTS idx_concessionari_google_place_id ON concessionari(google_place_id) WHERE google_place_id IS NOT NULL;

-- Indice su user_id
CREATE INDEX IF NOT EXISTS idx_concessionari_user_id ON concessionari(user_id) WHERE user_id IS NOT NULL;

-- Indice su status
CREATE INDEX IF NOT EXISTS idx_concessionari_status ON concessionari(status) WHERE status IS NOT NULL;

-- Indici geografici
CREATE INDEX IF NOT EXISTS idx_concessionari_regione ON concessionari(regione) WHERE regione IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_concessionari_provincia ON concessionari(provincia) WHERE provincia IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_concessionari_comune ON concessionari(comune) WHERE comune IS NOT NULL;

-- Indice su ragione_sociale per ricerche
CREATE INDEX IF NOT EXISTS idx_concessionari_ragione_sociale ON concessionari(ragione_sociale) WHERE ragione_sociale IS NOT NULL;

-- Indice su is_attivo
CREATE INDEX IF NOT EXISTS idx_concessionari_is_attivo ON concessionari(is_attivo) WHERE is_attivo IS NOT NULL;

-- ============================================================================
-- STEP 5: Crea trigger per aggiornare updated_at automaticamente
-- ============================================================================

-- Funzione per aggiornare updated_at
CREATE OR REPLACE FUNCTION update_concessionari_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS trigger_update_concessionari_updated_at ON concessionari;
CREATE TRIGGER trigger_update_concessionari_updated_at
    BEFORE UPDATE ON concessionari
    FOR EACH ROW
    EXECUTE FUNCTION update_concessionari_updated_at();

-- ============================================================================
-- STEP 6: Commenti per documentazione
-- ============================================================================

COMMENT ON TABLE concessionari IS 'Tabella concessionari semplificata con integrazione Google Places API Legacy';
COMMENT ON COLUMN concessionari.google_place_id IS 'Place ID univoco da Google Places';
COMMENT ON COLUMN concessionari.ragione_sociale IS 'Ragione sociale/Nome business da Google Places';
COMMENT ON COLUMN concessionari.nome_concessionario IS 'Nome concessionario estratto da Google Places';
COMMENT ON COLUMN concessionari.rating_medio IS 'Voto medio (0-5) da Google Places';
COMMENT ON COLUMN concessionari.numero_recensioni IS 'Numero totale di recensioni da Google Places';
COMMENT ON COLUMN concessionari.ultime_5_recensioni IS 'Array JSON con le ultime 5 recensioni complete: [{autore, voto, testo, data, foto_profilo, link_profilo}]';
COMMENT ON COLUMN concessionari.foto_urls IS 'Array JSON con URL delle prime 5 foto del business';
COMMENT ON COLUMN concessionari.orari_apertura IS 'Orari di apertura in formato JSON da Google Places';
COMMENT ON COLUMN concessionari.stato IS 'Stato Google Places: active (trovato), not_found (non trovato su Google), error (errore API)';

DO $$
BEGIN
    RAISE NOTICE '✅ Ristrutturazione tabella concessionari completata!';
END $$;
