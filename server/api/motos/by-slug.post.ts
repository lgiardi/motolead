import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
const supabase = createClient(supabaseUrl, supabaseKey)

// Client separato con SERVICE_ROLE_KEY per leggere la cache Google Places
// (necessario se RLS è abilitato sulla tabella google_places_cache)
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY 
  ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    })
  : supabase // Fallback a ANON_KEY se SERVICE_ROLE_KEY non disponibile

// Cache in memoria per categoria: evita di riscaricare tutte le moto ogni volta
// key: categoriaSlug -> { index: Map<motoSlug, motoId>, builtAt }
const motoSlugIndexByCategoria = new Map<string, { index: Map<string, string>; builtAt: number }>()
const MOTO_SLUG_INDEX_TTL_MS = 10 * 60 * 1000

// Cache in memoria per dettaglio moto (risposta già pronta)
const motoDetailCache = new Map<string, { data: any; builtAt: number }>()
const MOTO_DETAIL_TTL_MS = 5 * 60 * 1000

// Funzione per convertire categoria in slug URL
function categoryToSlug(categoria: string): string {
  if (!categoria) return 'moto'
  
  const categoryMap: Record<string, string> = {
    'Naked': 'naked',
    'Scooter Ruote alte': 'scooter',
    'Scooter Ruote basse': 'scooter',
    'Turismo': 'turismo',
    'Sportive': 'sportive',
    'Enduro Stradale': 'enduro',
    'Adventure': 'adventure',
    'Cruiser': 'cruiser',
    'Touring': 'touring'
  }
  
  return categoryMap[categoria] || 'moto'
}

// Funzione per creare slug da marca e modello
function createSlug(marca: string, modello: string): string {
  if (!marca || !modello) return ''
  
  const marcaSlug = marca.toLowerCase().replace(/\s+/g, '-')
  const modelloSlug = modello.toLowerCase().replace(/\s+/g, '-')
  
  return `${marcaSlug}-${modelloSlug}`
}

function normalizeCategoriaSlug(categoria: string): string {
  if (!categoria) return 'moto'
  return categoria.toLowerCase().replace(/\s+/g, '-')
}

// Funzione per normalizzare gli ID (UUID) in modo consistente
// Normalizza a lowercase e mantiene i trattini per garantire matching corretto
function normalizeId(id: any): string {
  if (!id) return ''
  const idStr = String(id).trim()
  // Se è un UUID, normalizza a lowercase mantenendo i trattini
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr)) {
    return idStr.toLowerCase()
  }
  // Altrimenti ritorna lowercase
  return idStr.toLowerCase()
}

async function getMotoIdByCategoriaESlug(categoriaSlug: string, motoSlug: string): Promise<string | null> {
  const now = Date.now()
  const categoriaNorm = normalizeCategoriaSlug(categoriaSlug)
  const cache = motoSlugIndexByCategoria.get(categoriaNorm)
  if (cache && now - cache.builtAt < MOTO_SLUG_INDEX_TTL_MS) {
    return cache.index.get(motoSlug) || null
  }

  // Ricostruisci indice SOLO per la categoria richiesta (molto più veloce)
  let motos: any[] | null = null
  let error: any = null

  // 1) tentativo diretto: categoria già in formato slug
  const res1 = await supabase
    .from('moto')
    .select('id, marca, modello, categoria')
    .eq('is_disponibile', true)
    .eq('categoria', categoriaNorm)
  motos = res1.data || null
  error = res1.error

  // 2) fallback: categoria in DB potrebbe avere spazi (es. "scooter ruote basse")
  if ((!motos || motos.length === 0) && !error) {
    const categoriaSpazi = categoriaNorm.replace(/-/g, ' ')
    const res2 = await supabase
      .from('moto')
      .select('id, marca, modello, categoria')
      .eq('is_disponibile', true)
      .ilike('categoria', categoriaSpazi)
    motos = res2.data || null
    error = res2.error
  }

  if (error) {
    console.error('Errore Supabase nel recupero indice moto (per categoria):', error)
    return null
  }

  const idx = new Map<string, string>()
  for (const m of motos || []) {
    const slug = createSlug(m.marca, m.modello)
    if (!slug || !m.id) continue
    if (!idx.has(slug)) idx.set(slug, m.id.toString())
  }

  motoSlugIndexByCategoria.set(categoriaNorm, { index: idx, builtAt: now })
  return idx.get(motoSlug) || null
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { categoria, slug, citta } = body
    
    if (!categoria || !slug) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Categoria e slug sono richiesti'
      })
    }
    
    // Lookup veloce: categoria+slug -> id (cache in memoria)
    // Nota: in DB la categoria può avere maiuscole/spazi: prova più varianti
    const categoriaNorm = normalizeCategoriaSlug(categoria)
    const motoId =
      (await getMotoIdByCategoriaESlug(categoriaNorm, slug)) ||
      (await getMotoIdByCategoriaESlug(categoria, slug))
    if (!motoId) {
      throw createError({ statusCode: 404, statusMessage: 'Moto non trovata' })
    }

    // Cache hit: restituisci subito (UX super veloce)
    // NOTA: Disabilitata temporaneamente per debug - la cache potrebbe servire dati vecchi senza Google Places
    // const cached = motoDetailCache.get(motoId)
    // if (cached && Date.now() - cached.builtAt < MOTO_DETAIL_TTL_MS) {
    //   return {
    //     ...cached.data,
    //     cittaSelezionata: citta || null
    //   }
    // }

    // Recupera solo la moto trovata (1 riga)
    const { data: motoTrovata, error: motoError } = await supabase
      .from('moto')
      .select('*')
      .eq('id', motoId)
      .single()

    if (motoError || !motoTrovata) {
      console.error('Errore Supabase nel recupero moto singola:', motoError)
      throw createError({
        statusCode: 404,
        statusMessage: 'Moto non trovata',
        data: motoError?.message
      })
    }
    
    // Recupera collegamenti moto-concessionari (senza join pesante)
    const { data: linkRows, error: linkError } = await supabase
      .from('moto_concessionari')
      .select('concessionario_id, prezzo_speciale, disponibile, quantita, colore, promozioni, foto_principale, note, moto_id')
      .eq('moto_id', motoTrovata.id.toString())

    if (linkError) {
      console.error(`Errore Supabase per collegamenti moto_concessionari (${motoTrovata.id}):`, linkError)
    }

    const linkSafe = (linkRows || []).filter(Boolean)
    const concessionarioIds = Array.from(new Set(linkSafe.map(r => r.concessionario_id).filter(Boolean))) as string[]
    
    console.log(`📋 Concessionario IDs da moto_concessionari:`, concessionarioIds.slice(0, 3).map(id => ({ id, type: typeof id })))

    // Recupera concessionari (solo active)
    let concessionariById = new Map<string, any>()
    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, nome, citta, provincia, telefono, email, via, status, ragione_sociale, cap')
        .in('id', concessionarioIds)
        .eq('status', 'active')

      if (concError) {
        console.error('Errore Supabase nel recupero concessionari:', concError)
      } else if (concessionari) {
        concessionariById = new Map(concessionari.map((c: any) => [c.id, c]))
      }
    }

    // Rating: NON usiamo più recensioni_concessionari, solo Google Places cache
    // Le recensioni vengono ora solo da google_places_cache (rating_medio, numero_recensioni)
    const ratingByConcessionarioId = new Map<string, { sum: number; count: number }>()
    // Tabella recensioni_concessionari rimossa - usiamo solo dati Google Places

    const concessionariConRating = linkSafe
      .map((row: any) => {
        const conc = concessionariById.get(row.concessionario_id)
        if (!conc) return null

        // Log per debug: confronta gli ID (solo per VELMOTOR per debug)
        if (conc.nome && conc.nome.includes('VELMOTOR')) {
          console.log(`🔍 VELMOTOR - ID confronto:`, {
            from_moto_concessionari: row.concessionario_id,
            from_concessionari_table: conc.id,
            types: {
              moto_concessionari: typeof row.concessionario_id,
              concessionari: typeof conc.id
            },
            normalized: {
              moto_concessionari: normalizeId(row.concessionario_id),
              concessionari: normalizeId(conc.id)
            },
            areEqual: row.concessionario_id === conc.id,
            areEqualAsString: String(row.concessionario_id) === String(conc.id),
            areEqualNormalized: normalizeId(row.concessionario_id) === normalizeId(conc.id)
          })
        }

        // Mantieni logica precedente: non filtriamo per città qui (lo fa il frontend)
        // Rating e recensioni vengono solo da google_places_cache (non più da recensioni_concessionari)
        // I valori di default (0) verranno sovrascritti dai dati della cache Google Places se presenti
        return {
          concessionari: conc,
          prezzo_speciale: row.prezzo_speciale,
          disponibile: row.disponibile,
          quantita: row.quantita,
          colore: row.colore,
          promozioni: row.promozioni,
          foto_principale: row.foto_principale,
          note: row.note,
          rating_medio: 0, // Verrà sovrascritto da google_places_cache se presente
          numero_recensioni: 0 // Verrà sovrascritto da google_places_cache se presente
        }
      })
      .filter(Boolean) as any[]

    // Estrai le città uniche dai concessionari attivi
    const cittaDisponibili = [...new Set(concessionariConRating.map(c => c.concessionari?.citta).filter(Boolean))]
    
    // Recupera dati Google Places dalla cache per tutti i concessionari
    // IMPORTANTE: Usa gli ID originali per la query (Supabase gestisce la normalizzazione)
    const googlePlacesConcessionarioIds = concessionariConRating.map(c => c.concessionari.id).filter(Boolean)
    let googlePlacesCache = new Map()
    
    // Log: mostra gli ID cercati
    if (googlePlacesConcessionarioIds.length > 0) {
      console.log(`🔍 Query cache Google Places per ${googlePlacesConcessionarioIds.length} concessionari`)
      console.log(`   IDs cercati (primi 5):`, googlePlacesConcessionarioIds.slice(0, 5).map(id => ({ id, normalizzato: normalizeId(id) })))
    }
    
    if (googlePlacesConcessionarioIds.length > 0) {
      // IMPORTANTE: Usa SERVICE_ROLE_KEY per leggere la cache (potrebbe avere RLS)
      // Supabase gestisce automaticamente la normalizzazione degli UUID nella query
      const { data: googleCache, error: googleCacheError } = await supabaseServiceRole
        .from('google_places_cache')
        .select('concessionario_id, nome_concessionario, rating_medio, numero_recensioni, telefono, email, sito_web, google_place_id, stato, citta, provincia, cap, indirizzo_completo, coordinate_lat, coordinate_lng, foto_urls, orari_apertura')
        .in('concessionario_id', googlePlacesConcessionarioIds)
        // NON filtrare per stato - recupera tutti i dati disponibili
      
      // Log: risultato della query
      if (googleCacheError) {
        console.error('❌ Errore query cache Google Places:', {
          message: googleCacheError.message,
          details: googleCacheError.details,
          hint: googleCacheError.hint,
          code: googleCacheError.code
        })
      } else {
        console.log(`📊 Query cache completata: ${googleCache?.length || 0} record trovati su ${googlePlacesConcessionarioIds.length} cercati`)
        // Log dettagliato: mostra cosa è stato trovato
        if (googleCache && googleCache.length > 0) {
          console.log(`✅ Dati trovati nella cache (primi 3):`, googleCache.slice(0, 3).map(c => ({
            concessionario_id: c.concessionario_id,
            nome_concessionario: c.nome_concessionario || 'NULL',
            rating_medio: c.rating_medio !== null && c.rating_medio !== undefined ? c.rating_medio : 'NULL',
            telefono: c.telefono || 'NULL',
            indirizzo_completo: c.indirizzo_completo ? c.indirizzo_completo.substring(0, 50) + '...' : 'NULL'
          })))
        } else {
          console.log(`⚠️ ATTENZIONE: La query Supabase alla cache NON ha trovato NESSUN record!`)
          console.log(`   IDs cercati:`, googlePlacesConcessionarioIds.slice(0, 5))
          console.log(`   Verifica che i dati siano stati salvati correttamente nella tabella google_places_cache`)
        }
      }
      
      // Log dettagliato: confronta gli ID cercati con quelli trovati
      if (googleCache && googleCache.length > 0) {
        const foundIds = googleCache.map(c => c.concessionario_id)
        const searchedIds = googlePlacesConcessionarioIds
        const missingIds = searchedIds.filter(id => !foundIds.some(foundId => normalizeId(foundId) === normalizeId(id)))
        
        console.log(`📊 Cache Google Places: ${googleCache.length} record trovati su ${googlePlacesConcessionarioIds.length} cercati`)
        if (missingIds.length > 0) {
          console.log(`⚠️ ${missingIds.length} ID cercati ma non trovati:`, missingIds.slice(0, 5).map(id => ({ id, normalizzato: normalizeId(id) })))
        }
        console.log(`✅ ID trovati:`, foundIds.slice(0, 3).map(id => ({ id, normalizzato: normalizeId(id) })))
      } else if (googlePlacesConcessionarioIds.length > 0) {
        console.log(`❌ Nessun dato nella cache per ${googlePlacesConcessionarioIds.length} concessionari`)
        console.log(`   IDs cercati (primi 3):`, googlePlacesConcessionarioIds.slice(0, 3).map(id => ({ id, normalizzato: normalizeId(id) })))
      }
      
      if (googleCache && googleCache.length > 0) {
        googleCache.forEach(cache => {
          // Log dettagliato per ogni record recuperato dalla cache
          console.log(`📦 Cache recuperata per concessionario_id ${cache.concessionario_id}:`, {
            nome_concessionario: cache.nome_concessionario ? `"${cache.nome_concessionario}" ✅` : '❌ NULL',
            rating_medio: cache.rating_medio !== null && cache.rating_medio !== undefined ? `${cache.rating_medio} ✅` : '❌ NULL',
            numero_recensioni: cache.numero_recensioni !== null && cache.numero_recensioni !== undefined ? `${cache.numero_recensioni} ✅` : '❌ NULL',
            telefono: cache.telefono ? `${cache.telefono} ✅` : '❌ NULL',
            indirizzo_completo: cache.indirizzo_completo ? `"${cache.indirizzo_completo}" ✅` : '❌ NULL',
            coordinate_lat: cache.coordinate_lat || '❌ NULL',
            coordinate_lng: cache.coordinate_lng || '❌ NULL',
            google_place_id: cache.google_place_id || '❌ NULL',
            stato: cache.stato
          })
          
          // Parse foto_urls se è una stringa JSON
          if (cache.foto_urls && typeof cache.foto_urls === 'string') {
            try {
              cache.foto_urls = JSON.parse(cache.foto_urls)
            } catch (e) {
              console.warn(`⚠️ Errore parsing foto_urls per ${cache.concessionario_id}:`, e)
              cache.foto_urls = []
            }
          }
          // Parse orari_apertura se è una stringa JSON
          if (cache.orari_apertura && typeof cache.orari_apertura === 'string') {
            try {
              cache.orari_apertura = JSON.parse(cache.orari_apertura)
            } catch (e) {
              console.warn(`⚠️ Errore parsing orari_apertura per ${cache.concessionario_id}:`, e)
              cache.orari_apertura = null
            }
          }
          // IMPORTANTE: Normalizza l'ID prima di salvarlo nella Map
          const cacheId = cache.concessionario_id
          const normalizedCacheId = normalizeId(cacheId)
          
          // Log dettagliato per ogni record salvato
          console.log(`💾 Salvataggio nella Map - cacheId:`, { 
            originale: cacheId,
            normalizzato: normalizedCacheId,
            type: typeof cacheId,
            hasNomeConcessionario: !!cache.nome_concessionario,
            hasRating: cache.rating_medio !== null && cache.rating_medio !== undefined,
            hasTelefono: !!cache.telefono,
            hasIndirizzo: !!cache.indirizzo_completo
          })
          
          // Salva con ID normalizzato come chiave principale
          googlePlacesCache.set(normalizedCacheId, cache)
          // Salva anche con l'ID originale per compatibilità
          if (normalizedCacheId !== String(cacheId)) {
            googlePlacesCache.set(String(cacheId), cache)
          }
        })
        // Log rimosso per ridurre rumore nel terminale
      } else {
        console.log(`ℹ️ Nessun dato Google Places in cache per ${googlePlacesConcessionarioIds.length} concessionari. Esegui batch-enrich per popolare la cache.`)
        console.log(`🔍 IDs cercati:`, googlePlacesConcessionarioIds)
      }
    }
    
    // Trasforma i dati per il frontend con mappatura completa dei campi tecnici
    const motoData = {
      id: motoTrovata.id,
      marca: motoTrovata.marca,
      modello: motoTrovata.modello,
      allestimento: motoTrovata.allestimento,
      categoria: motoTrovata.categoria,
      cilindrata: motoTrovata.cilindrata,
      prezzo: motoTrovata.prezzo,
      potenza: motoTrovata.potenza,
      // Mappatura camelCase per il frontend
      pesoASecco: motoTrovata.peso_a_secco,
      peso_a_secco: motoTrovata.peso_a_secco, // Mantieni anche snake_case per compatibilità
      peso_in_ordine_di_marcia: motoTrovata.peso_in_ordine_di_marcia,
      alimentazione: motoTrovata.alimentazione,
      trasmissione: motoTrovata.trasmissione,
      frizione: motoTrovata.frizione,
      rapporti: motoTrovata.rapporti || null,
      lunghezza: motoTrovata.lunghezza,
      larghezza: motoTrovata.larghezza,
      altezza: motoTrovata.altezza,
      altezza_minima_da_terra: motoTrovata.altezza_minima_da_terra,
      altezza_sella_da_terra_min: motoTrovata.altezza_sella_da_terra_min,
      altezza_sella_da_terra_max: motoTrovata.altezza_sella_da_terra_max,
      interasse: motoTrovata.interasse,
      // Mappatura camelCase per freni
      frenoAnteriore: motoTrovata.freno_anteriore,
      freno_anteriore: motoTrovata.freno_anteriore,
      frenoPosteriore: motoTrovata.freno_posteriore,
      freno_posteriore: motoTrovata.freno_posteriore,
      abs: motoTrovata.abs,
      // Mappatura camelCase per ruote
      ruotaAnteriore: motoTrovata.ruota_anteriore,
      ruota_anteriore: motoTrovata.ruota_anteriore,
      ruotaPosteriore: motoTrovata.ruota_posteriore,
      ruota_posteriore: motoTrovata.ruota_posteriore,
      tipoRuote: motoTrovata.tipo_ruote,
      tipo_ruote: motoTrovata.tipo_ruote,
      // Mappatura camelCase per serbatoio e consumo
      capacitaSerbatoio: motoTrovata.capacita_serbatoio_carburante,
      capacita_serbatoio_carburante: motoTrovata.capacita_serbatoio_carburante,
      capacita_riserva_carburante: motoTrovata.capacita_riserva_carburante,
      consumo: motoTrovata.consumo_medio_vmtc,
      consumo_medio_vmtc: motoTrovata.consumo_medio_vmtc,
      // Colore (se presente nel DB)
      colore: motoTrovata.colore || motoTrovata.colori?.[0] || null,
      colori: motoTrovata.colori || [],
      anno_inizio_produzione: motoTrovata.anno_inizio_produzione,
      anno_fine_produzione: motoTrovata.anno_fine_produzione,
      garanzia: motoTrovata.garanzia,
      optional: motoTrovata.optional,
      immagineCopertina: motoTrovata.immagine_copertina,
      // Assicurati che immaginiGallery sia sempre un array valido
      immaginiGallery: (() => {
        const gallery = motoTrovata.immagini_gallery
        if (!gallery) return []
        if (Array.isArray(gallery)) return gallery
        // Se è una stringa, prova a parsarla come JSON
        if (typeof gallery === 'string') {
          try {
            const parsed = JSON.parse(gallery)
            return Array.isArray(parsed) ? parsed : []
          } catch {
            return []
          }
        }
        return []
      })(),
      isDisponibile: motoTrovata.is_disponibile,
      isPromozione: motoTrovata.is_promozione,
      link: motoTrovata.link,
      alesaggio: motoTrovata.alesaggio,
      corsa: motoTrovata.corsa,
      cilindri: motoTrovata.cilindri,
      configurazione_cilindri: motoTrovata.configurazione_cilindri,
      disposizione_cilindri: motoTrovata.disposizione_cilindri,
      inclinazione_cilindri: motoTrovata.inclinazione_cilindri,
      inclinazione_cilindri_av: motoTrovata.inclinazione_cilindri_av,
      raffreddamento: motoTrovata.raffreddamento,
      cittaSelezionata: citta || null, // Aggiungi la città selezionata
      cittaDisponibili: cittaDisponibili, // Aggiungi le città disponibili
      concessionari: concessionariConRating.map(c => {
        // Recupera dati Google Places dalla cache
        // IMPORTANTE: Normalizza l'ID prima di cercare nella Map
        const concessionarioId = c.concessionari.id
        const normalizedId = normalizeId(concessionarioId)
        
        // Log rimosso per ridurre rumore nel terminale
        
        // Cerca prima con ID normalizzato (chiave principale)
        let googleData = googlePlacesCache.get(normalizedId)
        
        // Se non trovato, prova con l'ID originale come stringa
        if (!googleData) {
          googleData = googlePlacesCache.get(String(concessionarioId))
        }
        
        // Se ancora non trovato, fallback: cerca in tutte le chiavi normalizzate
        if (!googleData && googlePlacesCache.size > 0) {
          for (const [key, value] of googlePlacesCache.entries()) {
            const normalizedKey = normalizeId(key)
            if (normalizedKey === normalizedId) {
              googleData = value
              break
            }
          }
        }
        
        // DEBUG: Log dettagliato per verificare se i dati vengono trovati
        // Log per tutti i concessionari (non solo VELMOTOR) per diagnosticare meglio
        const shouldLog = c.concessionari.nome && (
          c.concessionari.nome.includes('VELMOTOR') || 
          c.concessionari.ragione_sociale?.includes('VELMOTOR') ||
          c.concessionari.nome.includes('ZIPPILLI')
        )
        
        if (shouldLog) {
          console.log(`🔍 DEBUG ${c.concessionari.nome} - Ricerca dati cache:`, {
            concessionarioId: concessionarioId,
            normalizedId: normalizedId,
            cacheSize: googlePlacesCache.size,
            found: !!googleData,
            googleData: googleData ? {
              nome_concessionario: googleData.nome_concessionario || 'NULL',
              rating_medio: googleData.rating_medio !== null && googleData.rating_medio !== undefined ? googleData.rating_medio : 'NULL',
              numero_recensioni: googleData.numero_recensioni !== null && googleData.numero_recensioni !== undefined ? googleData.numero_recensioni : 'NULL',
              telefono: googleData.telefono || 'NULL',
              indirizzo_completo: googleData.indirizzo_completo || 'NULL',
              coordinate_lat: googleData.coordinate_lat || 'NULL',
              coordinate_lng: googleData.coordinate_lng || 'NULL'
            } : 'NON TROVATO',
            cacheKeys: Array.from(googlePlacesCache.keys()).slice(0, 5),
            // Verifica se l'ID normalizzato corrisponde a qualche chiave nella Map
            matchingKeys: Array.from(googlePlacesCache.keys()).filter(key => normalizeId(key) === normalizedId)
          })
        }
        
        // Usa i dati se disponibili, anche se lo stato non è 'active' (potrebbero essere dati parziali)
        // IMPORTANTE: considera hasGoogleData true se ci sono QUALSIASI dati utili, anche se stato non è 'active'
        // Se googleData esiste, significa che è stato trovato nella cache, quindi haGoogleData = true
        const hasGoogleData = !!googleData
        
        // Log rimosso per ridurre rumore nel terminale - nessuna chiamata API, solo lettura cache
        
        // DEBUG: Log finale per concessionari specifici
        if (shouldLog) {
          console.log(`✅ DEBUG ${c.concessionari.nome} - Dati finali inviati al frontend:`, {
            nome_finale: googleData?.nome_concessionario || c.concessionari.ragione_sociale || c.concessionari.nome,
            nome_concessionario: googleData?.nome_concessionario || 'NULL',
            ragione_sociale: c.concessionari.ragione_sociale || 'NULL',
            nome_originale: c.concessionari.nome || 'NULL',
            rating_medio: googleData?.rating_medio ?? null,
            numero_recensioni: googleData?.numero_recensioni ?? 0,
            telefono: googleData?.telefono ?? null,
            indirizzo_completo: googleData?.indirizzo_completo ?? null,
            coordinate_lat: googleData?.coordinate_lat ?? null,
            coordinate_lng: googleData?.coordinate_lng ?? null,
            hasGoogleData: !!googleData
          })
        }
        
        return {
          id: c.concessionari.id,
          _id: c.concessionari.id, // Per compatibilità con il frontend
          nome: googleData?.nome_concessionario || c.concessionari.ragione_sociale || c.concessionari.nome, // Priorità: nome da Google Places, poi ragione_sociale, poi nome
          nome_concessionario: googleData?.nome_concessionario || null, // Nome da Google Places cache
          ragione_sociale: c.concessionari.ragione_sociale || null,
          // IMPORTANTE: Indirizzo da Google Places cache ha SEMPRE priorità se disponibile
          // Usa i dati dalla cache Google Places se presenti, altrimenti fallback a Supabase
          citta: googleData?.citta ?? c.concessionari.citta,
          provincia: googleData?.provincia ?? c.concessionari.provincia,
          via: googleData?.indirizzo_completo ? googleData.indirizzo_completo.split(',')[0] : (c.concessionari.via || null),
          cap: googleData?.cap ?? c.concessionari.cap,
          // TUTTI gli altri dati da Google Places (usa i dati se disponibili, anche se stato non è 'active')
          // IMPORTANTE: passa SEMPRE i dati se presenti nella cache, anche se null o 0
          // Usa ?? per distinguere tra null/undefined (non presente) e 0 (presente ma zero)
          // Se googleData esiste, passa sempre i valori (anche se null), altrimenti passa null
          telefono: googleData?.telefono ?? null,
          email: googleData?.email ?? null,
          sito_web: googleData?.sito_web ?? null,
          rating_medio: googleData?.rating_medio ?? null, // Passa anche se 0, solo null se non presente
          numero_recensioni: googleData?.numero_recensioni ?? 0, // Passa anche se 0
          google_place_id: googleData?.google_place_id ?? null,
          recensioni_google: hasGoogleData, // Flag per indicare se ha recensioni Google verificate
          foto_urls: googleData?.foto_urls ?? [], // Foto del profilo Google
          orari_apertura: googleData?.orari_apertura ?? null, // Orari del negozio
          indirizzo_completo: googleData?.indirizzo_completo ?? null, // Indirizzo completo da Google Places (esattamente come nella cache)
          coordinate_lat: googleData?.coordinate_lat ?? null, // Coordinate latitudine
          coordinate_lng: googleData?.coordinate_lng ?? null, // Coordinate longitudine
          // Dati moto-concessionario (sempre da Supabase)
          prezzo_speciale: c.prezzo_speciale,
          disponibile: c.disponibile,
          quantita: c.quantita,
          colore: c.colore,
          promozioni: c.promozioni, // JSONB con le promozioni
          foto_principale: c.foto_principale,
          note: c.note,
          immagineUrl: c.foto_principale || null
        }
      })
    }

    // Salva in cache (senza cittaSelezionata specifica)
    motoDetailCache.set(motoId, { data: { ...motoData, cittaSelezionata: null }, builtAt: Date.now() })
    
    return motoData
    
  } catch (error) {
    console.error('Errore API moto by slug:', error)
    // Se è già un errore H3 con statusCode, propagalo
    if ((error as any)?.statusCode) {
      throw error
    }
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore del server durante il recupero della moto.',
      data: (error as any)?.message
    })
  }
})
