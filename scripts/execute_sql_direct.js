import pg from 'pg'
const { Client } = pg

// Credenziali Supabase (da connection string o direttamente)
// Per ottenere la connection string: Supabase Dashboard -> Settings -> Database -> Connection string -> URI
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres.xffcrstnyfjthlaurlyx:[PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres'

// Se non hai la connection string, usa queste credenziali separate
const dbConfig = {
  host: 'aws-0-eu-central-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'postgres.xffcrstnyfjthlaurlyx',
  password: process.env.SUPABASE_DB_PASSWORD || 'YOUR_PASSWORD_HERE', // Serve la password del database
  ssl: {
    rejectUnauthorized: false
  }
}

async function executeSQL() {
  const client = new Client(dbConfig)
  
  try {
    console.log('🔌 Connessione al database Supabase...')
    await client.connect()
    console.log('✅ Connesso al database\n')

    const sqlScript = `
-- Script per aggiungere i nuovi campi alla tabella moto_concessionari
DO $$
BEGIN
    -- 1. Aggiungi campo stato_consegna (TEXT)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'stato_consegna'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN stato_consegna TEXT DEFAULT 'ordinabili';
        
        RAISE NOTICE '✅ Colonna stato_consegna aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna stato_consegna già esistente';
    END IF;

    -- 2. Aggiungi campo data_arrivo (DATE) per lo stato "in_arrivo"
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'data_arrivo'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN data_arrivo DATE;
        
        RAISE NOTICE '✅ Colonna data_arrivo aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna data_arrivo già esistente';
    END IF;

    -- 3. Aggiungi campo km_zero (BOOLEAN)
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'km_zero'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN km_zero BOOLEAN DEFAULT false;
        
        RAISE NOTICE '✅ Colonna km_zero aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna km_zero già esistente';
    END IF;

    -- 4. Aggiungi campo colori (JSONB array) per selezione multipla colori
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'moto_concessionari' 
        AND column_name = 'colori'
    ) THEN
        ALTER TABLE moto_concessionari 
        ADD COLUMN colori JSONB DEFAULT '[]'::jsonb;
        
        RAISE NOTICE '✅ Colonna colori aggiunta con successo';
    ELSE
        RAISE NOTICE 'ℹ️ Colonna colori già esistente';
    END IF;

    -- 5. Migra i dati esistenti: se colore esiste, copialo in colori come array
    UPDATE moto_concessionari
    SET colori = CASE 
        WHEN colore IS NOT NULL AND colore != '' THEN jsonb_build_array(colore)
        ELSE '[]'::jsonb
    END
    WHERE colori IS NULL OR colori = '[]'::jsonb;

    RAISE NOTICE '✅ Migrazione dati colore -> colori completata';

    -- 6. Aggiungi constraint per validare stato_consegna
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_name = 'moto_concessionari' 
        AND constraint_name = 'check_stato_consegna'
    ) THEN
        ALTER TABLE moto_concessionari
        ADD CONSTRAINT check_stato_consegna 
        CHECK (stato_consegna IN ('in_pronta_consegna', 'in_arrivo', 'ordinabili') OR stato_consegna IS NULL);
        
        RAISE NOTICE '✅ Constraint check_stato_consegna aggiunto';
    ELSE
        RAISE NOTICE 'ℹ️ Constraint check_stato_consegna già esistente';
    END IF;

END $$;
    `

    console.log('📝 Eseguo lo script SQL...')
    const result = await client.query(sqlScript)
    console.log('✅ Script eseguito con successo!\n')

    // Verifica le colonne aggiunte
    console.log('🔍 Verifico le colonne aggiunte...')
    const checkResult = await client.query(`
      SELECT 
        column_name,
        data_type,
        column_default,
        is_nullable
      FROM information_schema.columns
      WHERE table_name = 'moto_concessionari'
      AND column_name IN ('stato_consegna', 'data_arrivo', 'km_zero', 'colori')
      ORDER BY column_name;
    `)

    if (checkResult.rows.length > 0) {
      console.log('\n✅ Colonne trovate:')
      checkResult.rows.forEach(row => {
        console.log(`   - ${row.column_name}: ${row.data_type} (default: ${row.column_default || 'NULL'})`)
      })
    } else {
      console.log('⚠️  Nessuna colonna trovata (potrebbero non essere state aggiunte)')
    }

  } catch (error) {
    if (error.message.includes('password') || error.message.includes('authentication')) {
      console.error('❌ Errore di autenticazione. Serve la password del database.')
      console.error('📋 Per ottenere la password:')
      console.error('   1. Vai su Supabase Dashboard')
      console.error('   2. Settings -> Database')
      console.error('   3. Trova "Database password" o "Connection string"')
      console.error('   4. Imposta la variabile SUPABASE_DB_PASSWORD o modifica dbConfig.password')
    } else {
      console.error('❌ Errore:', error.message)
    }
    console.error('\n📋 Alternativa: Esegui lo script manualmente nel SQL Editor di Supabase')
    console.error('   File: scripts/add_stato_consegna_fields.sql')
  } finally {
    await client.end()
    console.log('\n🔌 Connessione chiusa')
  }
}

executeSQL()
