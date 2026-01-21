import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const supabaseUrl = 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

async function executeSQL() {
  try {
    console.log('🔍 Leggo lo script SQL...')
    const sqlPath = join(__dirname, 'add_stato_consegna_fields.sql')
    const sqlScript = readFileSync(sqlPath, 'utf-8')
    
    console.log('📝 Eseguo lo script SQL su Supabase...')
    console.log('⚠️  Nota: Supabase non supporta direttamente l\'esecuzione di script SQL complessi via API.')
    console.log('📋 Ecco lo script da eseguire manualmente nel SQL Editor di Supabase:\n')
    console.log('═══════════════════════════════════════════════════════════════')
    console.log(sqlScript)
    console.log('═══════════════════════════════════════════════════════════════\n')
    
    // Provo a eseguire le query una per una usando RPC o query dirette
    console.log('🔄 Provo ad aggiungere le colonne usando query dirette...\n')
    
    // 1. Aggiungi stato_consegna
    console.log('1️⃣ Aggiungo colonna stato_consegna...')
    try {
      const { error: error1 } = await supabaseAdmin.rpc('exec_sql', {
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
      })
      if (error1) {
        console.log('   ⚠️  RPC non disponibile, uso metodo alternativo')
      } else {
        console.log('   ✅ Colonna stato_consegna aggiunta')
      }
    } catch (e) {
      console.log('   ⚠️  RPC non disponibile')
    }
    
    // Metodo alternativo: uso query dirette se possibile
    // Nota: Supabase non permette ALTER TABLE via client, quindi dobbiamo usare il SQL Editor
    
    console.log('\n❌ Supabase non permette l\'esecuzione di ALTER TABLE via API client.')
    console.log('✅ Devi eseguire lo script SQL manualmente nel SQL Editor di Supabase:')
    console.log('   1. Vai su https://supabase.com/dashboard')
    console.log('   2. Seleziona il progetto')
    console.log('   3. Vai su SQL Editor')
    console.log('   4. Incolla lo script sopra')
    console.log('   5. Clicca su "Run"\n')
    
    // Verifica se le colonne esistono già
    console.log('🔍 Verifico se le colonne esistono già...')
    const { data: columns, error: checkError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*')
      .limit(1)
    
    if (checkError) {
      console.error('❌ Errore nel controllo:', checkError.message)
    } else {
      console.log('✅ Connessione al database OK')
      console.log('📋 Le colonne devono essere aggiunte manualmente tramite SQL Editor')
    }
    
  } catch (error) {
    console.error('❌ Errore:', error.message)
    console.error('Stack:', error.stack)
  }
}

executeSQL()
