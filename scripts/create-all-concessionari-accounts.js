import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Carica variabili d'ambiente dal file .env
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

try {
  const envFile = readFileSync(join(__dirname, '..', '.env'), 'utf-8')
  envFile.split('\n').forEach(line => {
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...valueParts] = trimmed.split('=')
      const value = valueParts.join('=').trim()
      if (key && value && !process.env[key]) {
        process.env[key] = value
      }
    }
  })
} catch (e) {
  console.log('⚠️  Impossibile leggere .env, uso variabili d\'ambiente di sistema')
}

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY non configurata!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

// Funzione per normalizzare la ragione sociale in email
function normalizeEmail(ragioneSociale) {
  if (!ragioneSociale) return null
  
  const normalized = ragioneSociale
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Rimuovi accenti
    .replace(/[^a-z0-9]/g, '') // Solo lettere e numeri
  
  if (!normalized || normalized.length < 3) {
    return null
  }
  
  return `${normalized}@prontomoto.it`
}

function getUniqueEmail(baseEmail, usedEmails) {
  if (!baseEmail) return null
  if (!usedEmails.has(baseEmail)) return baseEmail
  const [local, domain] = baseEmail.split('@')
  for (let i = 2; i < 1000; i++) {
    const candidate = `${local}-${i}@${domain}`
    if (!usedEmails.has(candidate)) {
      return candidate
    }
  }
  return null
}

// Funzione per generare password random
function generateRandomPassword() {
  const length = 16
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  return password
}

// Funzione per estrarre la via dall'indirizzo completo
function extractVia(indirizzoCompleto) {
  if (!indirizzoCompleto) return null
  const parts = indirizzoCompleto.split(',')
  if (parts.length > 0) {
    return parts[0].trim()
  }
  return indirizzoCompleto
}

// Funzione per estrarre sigla provincia (es. "GE" da "Genova")
function getSiglaProvincia(provincia) {
  if (!provincia) return 'XX'
  
  // Se è già una sigla (2 caratteri)
  if (provincia.length === 2) return provincia.toUpperCase()
  
  // Mappatura province comuni
  const mapProvincia = {
    'genova': 'GE',
    'milano': 'MI',
    'roma': 'RM',
    'torino': 'TO',
    'napoli': 'NA',
    'firenze': 'FI',
    'bologna': 'BO',
    'venezia': 'VE',
    'palermo': 'PA',
    'bari': 'BA',
    // Aggiungi altre se necessario
  }
  
  const key = provincia.toLowerCase().trim()
  return mapProvincia[key] || provincia.substring(0, 2).toUpperCase()
}

async function main() {
  console.log('🚀 Creazione account concessionari')
  console.log('===================================\n')
  
  // STEP 0: Carica tutti gli utenti auth per lookup email -> userId
  console.log('📥 STEP 0: Recupero utenti auth (lookup email)...')
  const emailToUserId = new Map()
  let page = 1
  const perPage = 1000
  while (true) {
    const { data: usersData, error: listError } = await supabase.auth.admin.listUsers({ page, perPage })
    if (listError) {
      console.error(`❌ Errore listUsers: ${listError.message}`)
      break
    }
    const users = usersData?.users || []
    users.forEach(u => {
      if (u.email) emailToUserId.set(u.email, u.id)
    })
    if (users.length < perPage) {
      break
    }
    page++
  }
  const usedEmails = new Set(emailToUserId.keys())
  console.log(`   ✅ Utenti auth caricati: ${emailToUserId.size}\n`)

  // STEP 1: Recupera tutti i record da google_places_cache_legacy
  console.log('📥 STEP 1: Recupero record da google_places_cache_legacy...')
  
  const { data: legacyRecords, error: fetchError } = await supabase
    .from('google_places_cache_legacy')
    .select('id, ragione_sociale, nome_concessionario, provincia, citta, telefono, sito_web, indirizzo_completo, regione, google_place_id, concessionario_id')
  
  if (fetchError) {
    console.error('❌ Errore recupero record:', fetchError.message)
    process.exit(1)
  }
  
  console.log(`   ✅ Trovati ${legacyRecords.length} record\n`)
  
  // Filtra quelli che hanno già un concessionario_id valido collegato
  const recordsToProcess = []
  
  for (const record of legacyRecords) {
    // Verifica se ha già un concessionario collegato
    if (record.concessionario_id) {
      const { data: existingConc } = await supabase
        .from('concessionari')
        .select('id')
        .eq('id', record.concessionario_id)
        .maybeSingle()
      
      if (existingConc) {
        console.log(`   ⏭️  Skip: ${record.nome_concessionario} (già collegato a concessionario ${record.concessionario_id})`)
        continue
      }
    }
    recordsToProcess.push(record)
  }
  
  console.log(`\n📊 Record da processare: ${recordsToProcess.length}\n`)
  
  if (recordsToProcess.length === 0) {
    console.log('✅ Nessun nuovo account da creare!')
    process.exit(0)
  }
  
  // STEP 2: Crea account per ogni record
  console.log('📥 STEP 2: Creazione account e concessionari...\n')
  
  let createdCount = 0
  let errorCount = 0
  let skippedCount = 0
  const createdAccounts = []
  
  for (let i = 0; i < recordsToProcess.length; i++) {
    const record = recordsToProcess[i]
    console.log(`[${i + 1}/${recordsToProcess.length}] ${record.nome_concessionario}`)
    
    // Genera email normalizzata
    const baseEmail = normalizeEmail(record.ragione_sociale || record.nome_concessionario)
    const email = getUniqueEmail(baseEmail, usedEmails)
    
    if (!email) {
      console.log(`   ⚠️  Skip: impossibile generare email`)
      skippedCount++
      continue
    }
    
    try {
      // Verifica se email già in concessionari
      const { data: existingConc } = await supabase
        .from('concessionari')
        .select('id')
        .eq('email', email)
        .maybeSingle()
      
      if (existingConc) {
        console.log(`   ⚠️  Skip: email ${email} già in concessionari`)
        // Aggiorna link legacy se manca
        const { error: updateLegacyError } = await supabase
          .from('google_places_cache_legacy')
          .update({ concessionario_id: existingConc.id })
          .eq('id', record.id)
        if (updateLegacyError) {
          console.log(`   ⚠️  Errore link legacy: ${updateLegacyError.message}`)
        } else {
          console.log(`   ✅ Link legacy aggiornato`)
        }
        skippedCount++
        continue
      }
      
      let userId = emailToUserId.get(email) || null
      let password = null
      
      if (!userId) {
        // Genera password e crea account auth.users
        password = generateRandomPassword()
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: email,
          password: password,
          email_confirm: true,
          user_metadata: {
            nome: record.nome_concessionario,
            tipo: 'concessionario'
          }
        })
        
        if (authError) {
          console.log(`   ❌ Errore creazione auth: ${authError.message}`)
          errorCount++
          continue
        }
        
        userId = authData.user.id
        emailToUserId.set(email, userId)
        usedEmails.add(email)
        console.log(`   ✅ Account auth creato: ${userId}`)
      } else {
        console.log(`   ✅ Account auth esistente: ${userId}`)
      }
      
      // IMPORTANTE: citta = provincia da google_places_cache_legacy
      const cittaValue = record.provincia || record.citta || 'Da completare'
      const provinciaValue = getSiglaProvincia(record.provincia || record.citta)
      
      // Crea record concessionari
      const concessionarioData = {
        user_id: userId,
        nome: record.nome_concessionario || record.ragione_sociale,
        ragione_sociale: record.ragione_sociale || record.nome_concessionario,
        email: email,
        telefono: record.telefono || null,
        citta: cittaValue, // PROVINCIA da legacy!
        provincia: provinciaValue,
        regione: record.regione || null,
        via: extractVia(record.indirizzo_completo),
        sito: record.sito_web || null,
        status: 'active',
        is_attivo: true
      }
      
      const { data: newConc, error: concError } = await supabase
        .from('concessionari')
        .insert(concessionarioData)
        .select()
        .single()
      
      if (concError) {
        console.log(`   ❌ Errore creazione concessionario: ${concError.message}`)
        // Elimina l'account auth creato
        await supabase.auth.admin.deleteUser(userId)
        errorCount++
        continue
      }
      
      console.log(`   ✅ Concessionario creato: ${newConc.id}`)
      
      // Aggiorna google_places_cache_legacy con concessionario_id
      const { error: updateError } = await supabase
        .from('google_places_cache_legacy')
        .update({ concessionario_id: newConc.id })
        .eq('id', record.id)
      
      if (updateError) {
        console.log(`   ⚠️  Errore link legacy: ${updateError.message}`)
      } else {
        console.log(`   ✅ Link legacy aggiornato`)
      }
      
      createdAccounts.push({
        nome: record.nome_concessionario,
        email: email,
        password: password,
        userId: userId,
        concessionarioId: newConc.id
      })
      
      createdCount++
      
    } catch (err) {
      console.log(`   ❌ Errore: ${err.message}`)
      errorCount++
    }
    
    // Delay per evitare rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  // STEP 3: Riepilogo
  console.log('\n===================================')
  console.log('✅ CREAZIONE COMPLETATA!\n')
  console.log('📋 Riepilogo:')
  console.log(`   - Record processati: ${recordsToProcess.length}`)
  console.log(`   - Account creati: ${createdCount}`)
  console.log(`   - Saltati: ${skippedCount}`)
  console.log(`   - Errori: ${errorCount}`)
  console.log('')
  
      // Lista account creati
  if (createdAccounts.length > 0) {
    console.log('📧 Account creati:')
    console.log('==================')
    createdAccounts.forEach((acc, i) => {
      console.log(`\n${i + 1}. ${acc.nome}`)
      console.log(`   Email: ${acc.email}`)
      console.log(`   Password: ${acc.password}`)
      console.log(`   User ID: ${acc.userId}`)
      console.log(`   Concessionario ID: ${acc.concessionarioId}`)
    })
  }
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
