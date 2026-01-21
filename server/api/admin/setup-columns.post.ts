import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { secret } = body

    // Protezione: richiede un secret per sicurezza
    if (secret !== 'setup-moto-columns-2024') {
      return { 
        success: false, 
        error: 'Secret non valido. Usa: { "secret": "setup-moto-columns-2024" }' 
      }
    }

    console.log('🔧 Setup colonne moto_concessionari...')

    // Poiché Supabase non permette ALTER TABLE via API, creiamo una funzione PostgreSQL
    // che può essere chiamata via RPC
    const createFunctionSQL = `
      CREATE OR REPLACE FUNCTION setup_moto_concessionari_columns()
      RETURNS TABLE(
        column_name TEXT,
        status TEXT,
        message TEXT
      )
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      DECLARE
        result RECORD;
      BEGIN
        -- 1. Aggiungi stato_consegna
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'stato_consegna'
        ) THEN
          EXECUTE 'ALTER TABLE moto_concessionari ADD COLUMN stato_consegna TEXT DEFAULT ''ordinabili''';
          RETURN QUERY SELECT 'stato_consegna'::TEXT, 'added'::TEXT, 'Colonna aggiunta'::TEXT;
        ELSE
          RETURN QUERY SELECT 'stato_consegna'::TEXT, 'exists'::TEXT, 'Colonna già esistente'::TEXT;
        END IF;

        -- 2. Aggiungi data_arrivo
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'data_arrivo'
        ) THEN
          EXECUTE 'ALTER TABLE moto_concessionari ADD COLUMN data_arrivo DATE';
          RETURN QUERY SELECT 'data_arrivo'::TEXT, 'added'::TEXT, 'Colonna aggiunta'::TEXT;
        ELSE
          RETURN QUERY SELECT 'data_arrivo'::TEXT, 'exists'::TEXT, 'Colonna già esistente'::TEXT;
        END IF;

        -- 3. Aggiungi km_zero
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'km_zero'
        ) THEN
          EXECUTE 'ALTER TABLE moto_concessionari ADD COLUMN km_zero BOOLEAN DEFAULT false';
          RETURN QUERY SELECT 'km_zero'::TEXT, 'added'::TEXT, 'Colonna aggiunta'::TEXT;
        ELSE
          RETURN QUERY SELECT 'km_zero'::TEXT, 'exists'::TEXT, 'Colonna già esistente'::TEXT;
        END IF;

        -- 4. Aggiungi colori
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'moto_concessionari' AND column_name = 'colori'
        ) THEN
          EXECUTE 'ALTER TABLE moto_concessionari ADD COLUMN colori JSONB DEFAULT ''[]''::jsonb';
          RETURN QUERY SELECT 'colori'::TEXT, 'added'::TEXT, 'Colonna aggiunta'::TEXT;
        ELSE
          RETURN QUERY SELECT 'colori'::TEXT, 'exists'::TEXT, 'Colonna già esistente'::TEXT;
        END IF;

        -- 5. Migra dati
        EXECUTE 'UPDATE moto_concessionari SET colori = CASE WHEN colore IS NOT NULL AND colore != '''' THEN jsonb_build_array(colore) ELSE ''[]''::jsonb END WHERE colori IS NULL OR colori = ''[]''::jsonb';
        RETURN QUERY SELECT 'migrate_colori'::TEXT, 'done'::TEXT, 'Migrazione dati completata'::TEXT;

        -- 6. Aggiungi constraint
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints 
          WHERE table_name = 'moto_concessionari' AND constraint_name = 'check_stato_consegna'
        ) THEN
          EXECUTE 'ALTER TABLE moto_concessionari ADD CONSTRAINT check_stato_consegna CHECK (stato_consegna IN (''in_pronta_consegna'', ''in_arrivo'', ''ordinabili'') OR stato_consegna IS NULL)';
          RETURN QUERY SELECT 'constraint'::TEXT, 'added'::TEXT, 'Constraint aggiunto'::TEXT;
        ELSE
          RETURN QUERY SELECT 'constraint'::TEXT, 'exists'::TEXT, 'Constraint già esistente'::TEXT;
        END IF;
      END;
      $$;
    `

    // Provo a creare la funzione usando una query SQL diretta
    // Nota: Supabase non permette questo via client, quindi dobbiamo usare il SQL Editor
    
    return {
      success: false,
      error: 'Supabase non permette ALTER TABLE via API client per motivi di sicurezza.',
      instructions: {
        step1: 'Vai su https://supabase.com/dashboard',
        step2: 'Seleziona il progetto: xffcrstnyfjthlaurlyx',
        step3: 'Vai su SQL Editor (menu laterale)',
        step4: 'Crea una nuova query',
        step5: 'Copia e incolla lo script da: scripts/add_stato_consegna_fields.sql',
        step6: 'Clicca su "Run" (o premi Ctrl+Enter)',
        step7: 'Verifica che le colonne siano state aggiunte correttamente'
      },
      sqlScript: createFunctionSQL
    }

  } catch (error: any) {
    console.error('❌ Errore:', error)
    return { 
      success: false, 
      error: error.message || 'Errore sconosciuto' 
    }
  }
})
