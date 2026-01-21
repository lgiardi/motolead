import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

async function addColumns() {
  try {
    console.log('🔧 Aggiungo le colonne alla tabella moto_concessionari...\n')

    // Query SQL da eseguire
    const queries = [
      // 1. Aggiungi stato_consegna
      {
        name: 'stato_consegna',
        sql: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'moto_concessionari' AND column_name = 'stato_consegna'
            ) THEN
              ALTER TABLE moto_concessionari ADD COLUMN stato_consegna TEXT DEFAULT 'ordinabili';
            END IF;
          END $$;
        `
      },
      // 2. Aggiungi data_arrivo
      {
        name: 'data_arrivo',
        sql: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'moto_concessionari' AND column_name = 'data_arrivo'
            ) THEN
              ALTER TABLE moto_concessionari ADD COLUMN data_arrivo DATE;
            END IF;
          END $$;
        `
      },
      // 3. Aggiungi km_zero
      {
        name: 'km_zero',
        sql: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'moto_concessionari' AND column_name = 'km_zero'
            ) THEN
              ALTER TABLE moto_concessionari ADD COLUMN km_zero BOOLEAN DEFAULT false;
            END IF;
          END $$;
        `
      },
      // 4. Aggiungi colori
      {
        name: 'colori',
        sql: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'moto_concessionari' AND column_name = 'colori'
            ) THEN
              ALTER TABLE moto_concessionari ADD COLUMN colori JSONB DEFAULT '[]'::jsonb;
            END IF;
          END $$;
        `
      },
      // 5. Migra dati colore -> colori
      {
        name: 'migrate_colori',
        sql: `
          UPDATE moto_concessionari
          SET colori = CASE 
            WHEN colore IS NOT NULL AND colore != '' THEN jsonb_build_array(colore)
            ELSE '[]'::jsonb
          END
          WHERE colori IS NULL OR colori = '[]'::jsonb;
        `
      },
      // 6. Aggiungi constraint
      {
        name: 'constraint_stato_consegna',
        sql: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.table_constraints 
              WHERE table_name = 'moto_concessionari' AND constraint_name = 'check_stato_consegna'
            ) THEN
              ALTER TABLE moto_concessionari
              ADD CONSTRAINT check_stato_consegna 
              CHECK (stato_consegna IN ('in_pronta_consegna', 'in_arrivo', 'ordinabili') OR stato_consegna IS NULL);
            END IF;
          END $$;
        `
      }
    ]

    // Provo a eseguire usando REST API direttamente
    console.log('📡 Uso REST API di Supabase per eseguire le query...\n')

    for (const query of queries) {
      try {
        console.log(`⏳ Eseguo: ${query.name}...`)
        
        // Usa fetch diretto per chiamare l'API REST di Supabase
        const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseServiceKey,
            'Authorization': `Bearer ${supabaseServiceKey}`
          },
          body: JSON.stringify({ sql: query.sql })
        })

        if (response.ok) {
          console.log(`   ✅ ${query.name} completato`)
        } else {
          const errorText = await response.text()
          console.log(`   ⚠️  ${query.name}: ${errorText.substring(0, 100)}`)
        }
      } catch (e) {
        console.log(`   ⚠️  ${query.name}: RPC non disponibile, uso metodo alternativo`)
      }
    }

    // Metodo alternativo: crea una funzione PostgreSQL che può essere chiamata
    console.log('\n🔄 Provo metodo alternativo: creo funzione PostgreSQL...\n')

    const createFunctionSQL = `
      CREATE OR REPLACE FUNCTION add_moto_concessionari_columns()
      RETURNS void
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      BEGIN
        -- Aggiungi stato_consegna
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'stato_consegna'
        ) THEN
          ALTER TABLE moto_concessionari ADD COLUMN stato_consegna TEXT DEFAULT 'ordinabili';
        END IF;

        -- Aggiungi data_arrivo
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'data_arrivo'
        ) THEN
          ALTER TABLE moto_concessionari ADD COLUMN data_arrivo DATE;
        END IF;

        -- Aggiungi km_zero
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'km_zero'
        ) THEN
          ALTER TABLE moto_concessionari ADD COLUMN km_zero BOOLEAN DEFAULT false;
        END IF;

        -- Aggiungi colori
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'colori'
        ) THEN
          ALTER TABLE moto_concessionari ADD COLUMN colori JSONB DEFAULT '[]'::jsonb;
        END IF;

        -- Migra dati
        UPDATE moto_concessionari
        SET colori = CASE 
          WHEN colore IS NOT NULL AND colore != '' THEN jsonb_build_array(colore)
          ELSE '[]'::jsonb
        END
        WHERE colori IS NULL OR colori = '[]'::jsonb;

        -- Aggiungi constraint
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints 
          WHERE table_name = 'moto_concessionari' AND constraint_name = 'check_stato_consegna'
        ) THEN
          ALTER TABLE moto_concessionari
          ADD CONSTRAINT check_stato_consegna 
          CHECK (stato_consegna IN ('in_pronta_consegna', 'in_arrivo', 'ordinabili') OR stato_consegna IS NULL);
        END IF;
      END;
      $$;
    `

    // Provo a creare la funzione usando una query diretta
    try {
      const { error: funcError } = await supabaseAdmin.rpc('exec_sql', { sql: createFunctionSQL })
      if (funcError) {
        console.log('⚠️  Non posso creare funzione via RPC')
      } else {
        console.log('✅ Funzione creata, la chiamo...')
        const { error: callError } = await supabaseAdmin.rpc('add_moto_concessionari_columns')
        if (callError) {
          console.log('⚠️  Errore chiamata funzione:', callError.message)
        } else {
          console.log('✅ Colonne aggiunte con successo!')
        }
      }
    } catch (e) {
      console.log('⚠️  Metodo RPC non disponibile')
    }

    console.log('\n📋 ISTRUZIONI MANUALI:')
    console.log('═══════════════════════════════════════════════════════════════')
    console.log('Poiché Supabase non permette ALTER TABLE via API, devi eseguire')
    console.log('lo script SQL manualmente nel SQL Editor:')
    console.log('')
    console.log('1. Vai su: https://supabase.com/dashboard')
    console.log('2. Seleziona il progetto: xffcrstnyfjthlaurlyx')
    console.log('3. Vai su: SQL Editor (menu laterale)')
    console.log('4. Crea una nuova query')
    console.log('5. Copia e incolla lo script da: scripts/add_stato_consegna_fields.sql')
    console.log('6. Clicca su "Run" (o premi Ctrl+Enter)')
    console.log('═══════════════════════════════════════════════════════════════\n')

  } catch (error) {
    console.error('❌ Errore:', error.message)
  }
}

addColumns()
