import { createClient } from '@supabase/supabase-js'
import { getQuery } from 'h3'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 12
    const offset = (page - 1) * limit
    
    console.log('🚀 API /api/motos chiamata con:', { page, limit, offset, query: JSON.stringify(query) })
    
    // Filtri opzionali
    const categoria = query.categoria as string
    const marca = query.marca as string
    const modello = query.modello as string
    const allestimento = query.allestimento as string
    const provincia = query.provincia as string
    
    // Query 1: Recupera le moto (con paginazione per infinite scroll)
    // Ottimizzazione: rimossi test non necessari per migliorare performance
    let motosQuery = supabase
      .from('moto')
      .select(`
        id,
        marca,
        modello,
        allestimento,
        categoria,
        cilindrata,
        prezzo,
        immagine_copertina,
        immagini_gallery,
        is_disponibile,
        is_promozione
      `, { count: limit < 10000 ? 'exact' : undefined })
    
    // Applica sempre il filtro is_disponibile=true per mostrare solo moto disponibili
    motosQuery = motosQuery.eq('is_disponibile', true)
    
    // Applica filtri
    if (categoria) {
      motosQuery = motosQuery.eq('categoria', categoria)
    }
    if (marca) {
      motosQuery = motosQuery.eq('marca', marca)
    }
    if (modello) {
      motosQuery = motosQuery.eq('modello', modello)
    }
    if (allestimento) {
      motosQuery = motosQuery.eq('allestimento', allestimento)
    }
    
    // Paginazione solo se limit < 10000 (caricamento completo per filtri)
    // Se limit >= 10000, carica tutte le moto usando paginazione automatica (Supabase max 1000 per query)
    // Se c'è un filtro città, carica più moto prima di applicare il filtro (per non perdere risultati)
    let motos: any[] = []
    let motosError: any = null
    let count: number | null = null
    
    // Se c'è un filtro di localizzazione, usa un limit temporaneo maggiore per caricare più moto prima di filtrare
    const hasLocationFilter = provincia
    const effectiveLimit = hasLocationFilter ? 1000 : limit
    const needsPostFilterPagination = hasLocationFilter && limit < 10000
    
    if (limit >= 10000 || needsPostFilterPagination) {
      // Carica tutte le moto usando paginazione (Supabase max 1000 per query)
      const supabaseLimit = 1000
      let currentOffset = 0
      let hasMore = true
      
      // Se c'è un filtro di localizzazione, carica solo 1000 moto (non tutte)
      const maxMotosToLoad = needsPostFilterPagination ? 1000 : 20000
      
      while (hasMore) {
        // Ricostruiamo la query per ogni chunk (Supabase non permette .range() multipli sulla stessa query)
        let chunkQuery = supabase
          .from('moto')
          .select(`
            id,
            marca,
            modello,
            allestimento,
            categoria,
            cilindrata,
            prezzo,
            immagine_copertina,
            immagini_gallery,
            is_disponibile,
            is_promozione
          `)
        
        // Applica sempre il filtro is_disponibile=true
        chunkQuery = chunkQuery.eq('is_disponibile', true)
        if (categoria) {
          chunkQuery = chunkQuery.eq('categoria', categoria)
        }
        if (marca) {
          chunkQuery = chunkQuery.eq('marca', marca)
        }
        if (modello) {
          chunkQuery = chunkQuery.eq('modello', modello)
        }
        if (allestimento) {
          chunkQuery = chunkQuery.eq('allestimento', allestimento)
        }
        
        const paginatedQuery = chunkQuery.range(currentOffset, currentOffset + supabaseLimit - 1)
        const result = await paginatedQuery
        
        if (result.error) {
          motosError = result.error
          hasMore = false
          break
        }
        
        if (result.data && result.data.length > 0) {
          motos.push(...result.data)
          // Se abbiamo meno di 1000 risultati, abbiamo finito
          if (result.data.length < supabaseLimit) {
            hasMore = false
          } else {
            currentOffset += supabaseLimit
          }
        } else {
          hasMore = false
        }
        
        // Safety limit: non caricare più del limite massimo
        if (motos.length >= maxMotosToLoad) {
          console.log(`⚠️ Raggiunto limite sicurezza (${maxMotosToLoad} moto), interrompo il caricamento`)
          hasMore = false
        }
      }
      
      console.log(`✅ Caricate ${motos.length} moto usando paginazione automatica`)
      
      // Count totale (solo se necessario e non troppo costoso)
      // Ricostruiamo la query con gli stessi filtri per il count
      let countQuery = supabase
        .from('moto')
        .select('id', { count: 'exact', head: true })
      
      // Applica sempre il filtro is_disponibile=true
      countQuery = countQuery.eq('is_disponibile', true)
      if (categoria) {
        countQuery = countQuery.eq('categoria', categoria)
      }
      if (marca) {
        countQuery = countQuery.eq('marca', marca)
      }
      if (modello) {
        countQuery = countQuery.eq('modello', modello)
      }
      if (allestimento) {
        countQuery = countQuery.eq('allestimento', allestimento)
      }
      
      const countResult = await countQuery
      count = countResult.count || motos.length
    } else {
      // Comportamento normale: applica paginazione direttamente (senza filtro città)
      motosQuery = motosQuery.range(offset, offset + limit - 1)
      const motosResult = await motosQuery
      motos = motosResult.data || []
      motosError = motosResult.error
      count = motosResult.count
    }
    
    // Se abbiamo caricato più moto per il filtro di localizzazione, dobbiamo applicare il filtro e poi la paginazione
    let motosBeforeLocationFilter = motos
    if (needsPostFilterPagination) {
      // Le moto sono già caricate (1000), ora dobbiamo applicare il filtro di localizzazione dopo
      // e poi la paginazione. Questo verrà fatto dopo aver caricato i concessionari.
      console.log(`🔍 Filtro localizzazione attivo: caricate ${motos.length} moto per filtrare dopo`)
    }
    
    console.log('📦 Risultato query moto:', { 
      count: motos?.length || 0, 
      error: motosError?.message,
      hasData: !!motos 
    })
    
    if (motosError) {
      console.error('❌ Errore Supabase nel recupero moto:', motosError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore del server durante il recupero delle moto.',
        data: motosError.message
      })
    }
    
    if (!motos || motos.length === 0) {
      console.log('⚠️ Nessuna moto trovata nel database con is_disponibile=true')
      console.log('🔍 Verifica: ci sono moto nel database?')
      console.log('🔍 Query params:', { page, limit, offset, categoria, marca, modello, allestimento, provincia })
      
      // Test: verifica se ci sono moto nel database (senza filtri)
      const testQuery = await supabase
        .from('moto')
        .select('id', { count: 'exact', head: true })
        .eq('is_disponibile', true)
        .limit(1)
      
      console.log('🔍 Test query (solo count):', { 
        count: testQuery.count, 
        error: testQuery.error?.message 
      })
      
      return {
        data: [],
        total: 0,
        page: 1,
        limit: limit < 10000 ? limit : 0,
        hasMore: false
      }
    }
    
    console.log(`✅ Trovate ${motos.length} moto nel database`)
    if (marca) {
      console.log(`🔍 Filtro marca attivo: ${marca}`)
      const motoMarca = motos.filter(m => m.marca === marca)
      console.log(`📊 Moto ${marca} trovate: ${motoMarca.length}`)
    }
    
    // Query 2: Recupera TUTTI i collegamenti moto-concessionari per le moto caricate (in una singola query)
    // IMPORTANTE: Recupera i collegamenti per TUTTE le moto filtrate, non solo quelle con marca specifica
    // Questo garantisce che anche quando si filtra per marca, vengano mostrati tutti i concessionari collegati
    const motoIds = motos.map(m => m.id.toString())
    console.log(`🔍 Recupero collegamenti per ${motoIds.length} moto (primi 5 ID: ${motoIds.slice(0, 5).join(', ')})`)
    
    // moto_id è UUID: una .in() con centinaia di UUID può far fallire la fetch per URL troppo lungo.
    // Quindi chunkiamo la richiesta per non superare i limiti.
    let linkRows: any[] = []
    const chunkSize = 75
    try {
      for (let i = 0; i < motoIds.length; i += chunkSize) {
        const chunk = motoIds.slice(i, i + chunkSize)
        // Recupera TUTTI i collegamenti esistenti nel database Supabase
        // NON applicare NESSUN filtro: vogliamo TUTTI i collegamenti esistenti
        // (manuali, automatici, disponibili=true, disponibile=NULL, disponibile=false)
        // Il filtro disponibile verrà applicato dopo nel codice JavaScript
        const { data, error: linkError } = await supabase
          .from('moto_concessionari')
          .select('moto_id, concessionario_id, disponibile, selezionata_manualmente')
          .in('moto_id', chunk)
        
        if (linkError) {
          console.error('❌ Errore nel recupero collegamenti moto-concessionari (chunk):', linkError)
          continue
        }
        if (data && data.length) {
          linkRows.push(...data)
          console.log(`✅ Recuperati ${data.length} collegamenti per chunk ${i / chunkSize + 1}`)
        }
      }
    } catch (linkErr) {
      // Se fallisce la fetch, prosegui comunque restituendo le moto senza concessionari
      console.error('❌ Errore fetch moto_concessionari, procedo senza collegamenti:', linkErr)
      linkRows = []
    }
    
    console.log(`📊 Totale collegamenti recuperati: ${linkRows.length}`)
    if (marca && linkRows.length > 0) {
      // Verifica se ci sono collegamenti per moto della marca filtrata
      const motoIdsMarca = motos.filter(m => m.marca === marca).map(m => m.id.toString())
      const linkRowsMarca = linkRows.filter(l => motoIdsMarca.includes(l.moto_id?.toString()))
      console.log(`📊 Collegamenti per marca ${marca}: ${linkRowsMarca.length} su ${linkRows.length} totali`)
    }
    
    // Query 3: Recupera TUTTI i concessionari coinvolti (in una singola query)
    const concessionarioIds = [...new Set((linkRows || []).map(r => r.concessionario_id).filter(Boolean))]
    console.log(`🔍 Trovati ${linkRows.length} collegamenti per ${concessionarioIds.length} concessionari unici`)
    
    let concessionariById = new Map()
    
    if (concessionarioIds.length > 0) {
      // NON filtrare per status='active' qui: vogliamo vedere anche i concessionari pending
      // Il filtro status verrà applicato dopo se necessario
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, nome, citta, provincia, regione, telefono, email, status, ragione_sociale, cap')
        .in('id', concessionarioIds)
      
      if (concError) {
        console.error('❌ Errore nel recupero concessionari:', concError)
      } else if (concessionari) {
        // Filtra solo quelli attivi per la mappa
        const concessionariAttivi = concessionari.filter(c => c.status === 'active')
        concessionariById = new Map(concessionariAttivi.map(c => [c.id, c]))
        console.log(`✅ Recuperati ${concessionariAttivi.length} concessionari attivi su ${concessionari.length} totali`)
        
        // Log per debug: mostra concessionari senza città
        const senzaCitta = concessionariAttivi.filter(c => !c.citta || c.citta.trim() === '')
        if (senzaCitta.length > 0) {
          console.warn(`⚠️ ${senzaCitta.length} concessionari attivi senza città:`, senzaCitta.map(c => ({ id: c.id, nome: c.nome })))
        }
      }
    } else {
      console.warn('⚠️ Nessun concessionario trovato nei collegamenti!')
    }
    
    // Mappa moto_id -> concessionari (in memoria, super veloce)
    const concessionariByMotoId = new Map()
    if (linkRows && linkRows.length > 0) {
      linkRows.forEach(item => {
        const conc = item.concessionario_id ? concessionariById.get(item.concessionario_id) : null
        if (!conc) return
        
        // Include tutte le moto con disponibile = true o NULL (sia ordinabili che in pronta consegna)
        // NULL viene considerato come "disponibile" per compatibilità con moto collegate automaticamente
        // Non filtrare per selezionata_manualmente: vogliamo tutte le moto collegate (sia manuali che automatiche)
        // Escludi solo se disponibile è esplicitamente false
        const isDisponibile = item.disponibile !== false && item.disponibile !== 'false' && item.disponibile !== 0
        if (!isDisponibile) {
          // Log solo per debug (primi 3 esclusi)
          if (linkRows.indexOf(item) < 3) {
            console.log(`⚠️ Collegamento escluso: moto_id=${item.moto_id}, disponibile=${item.disponibile}`)
          }
          return
        }
        
        // NON applicare il filtro città qui - aggiungi TUTTI i concessionari alla mappa
        // Il filtro città verrà applicato dopo nel filtro finale delle moto (righe 350-356)
        // Questo garantisce che tutte le moto con concessionari nella città selezionata vengano mostrate
        
        const motoId = item.moto_id?.toString()
        if (!motoId) return
        
        if (!concessionariByMotoId.has(motoId)) {
          concessionariByMotoId.set(motoId, [])
        }
        
        // Valida che il comune sia presente
        if (conc.citta && conc.citta.trim() !== '') {
          concessionariByMotoId.get(motoId).push({
            _id: conc.id,
            id: conc.id,
            nome: conc.nome,
            citta: conc.citta.trim(),
            comune: conc.citta.trim(), // Alias per compatibilità
            provincia: conc.provincia || null,
            regione: conc.regione || null,
            telefono: conc.telefono || null,
            email: conc.email || null,
            ragione_sociale: conc.ragione_sociale || null,
            cap: conc.cap || null
          })
        } else {
          console.warn(`⚠️ Concessionario ${conc.nome} (${conc.id}) senza comune per moto ${motoId}`)
        }
      })
    }
    
    // Recupera dati Google Places dalla cache per tutti i concessionari
    const allConcessionarioIds = Array.from(new Set(Array.from(concessionariByMotoId.values()).flat().map(c => c.id).filter(Boolean)))
    let googlePlacesCache = new Map()
    
    if (allConcessionarioIds.length > 0) {
      const { data: googleCache } = await supabase
        .from('google_places_cache')
        .select('concessionario_id, rating_medio, numero_recensioni, telefono, email, sito_web, google_place_id, stato, citta, provincia, cap, indirizzo_completo, foto_urls, orari_apertura')
        .in('concessionario_id', allConcessionarioIds)
        .eq('stato', 'active')
      
      if (googleCache) {
        googleCache.forEach(cache => {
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
          googlePlacesCache.set(cache.concessionario_id, cache)
        })
      }
    }
    
    // Associa i concessionari alle moto
    // IMPORTANTE: Restituisci TUTTE le moto, anche quelle senza concessionari
    const motosWithConcessionari = motos.map((moto) => {
      const motoId = moto.id.toString()
      const concessionari = (concessionariByMotoId.get(motoId) || []).map(conc => {
        // Aggiungi dati Google Places se disponibili
        const googleData = googlePlacesCache.get(conc.id)
        const hasGoogleData = googleData && googleData.stato === 'active'
        
        return {
          ...conc,
          // Indirizzo da Google Places se disponibile, altrimenti da Supabase (solo per display)
          citta: hasGoogleData ? (googleData.citta || conc.citta) : conc.citta,
          provincia: hasGoogleData ? (googleData.provincia || conc.provincia) : conc.provincia,
          cap: hasGoogleData ? (googleData.cap || conc.cap) : conc.cap,
          // TUTTI gli altri dati SOLO da Google Places (se disponibili)
          telefono: hasGoogleData ? (googleData.telefono || null) : null,
          email: hasGoogleData ? (googleData.email || null) : null,
          sito_web: hasGoogleData ? (googleData.sito_web || null) : null,
          rating_medio: hasGoogleData ? (googleData.rating_medio || null) : null,
          numero_recensioni: hasGoogleData ? (googleData.numero_recensioni || 0) : 0,
          google_place_id: googleData?.google_place_id || null,
          recensioni_google: hasGoogleData,
          foto_urls: hasGoogleData ? (googleData.foto_urls || []) : [], // Foto del profilo Google
          orari_apertura: hasGoogleData ? (googleData.orari_apertura || null) : null // Orari del negozio
        }
      })
      
      // Log per debug solo per le prime 5 moto o se ci sono problemi
      if (motos.indexOf(moto) < 5 || concessionari.length === 0) {
        console.log(`🔍 Moto ${moto.marca} ${moto.modello} (${motoId}): ${concessionari.length} concessionari`, 
          concessionari.length > 0 ? concessionari.map(c => c.nome + ' - ' + c.citta).join(', ') : 'nessuno')
      }
      
      return {
        _id: moto.id,
        id: moto.id,
        marca: moto.marca,
        modello: moto.modello,
        allestimento: moto.allestimento,
        categoria: moto.categoria,
        cilindrata: moto.cilindrata,
        prezzo: moto.prezzo,
        immagineUrl: moto.immagine_copertina,
        immaginiGallery: Array.isArray((moto as any).immagini_gallery) ? (moto as any).immagini_gallery : [],
        concessionariCount: concessionari.length,
        concessionari: concessionari // Array vuoto se non ci sono concessionari
      }
    })
    
    // Log riepilogativo
    const motoConConcessionari = motosWithConcessionari.filter(m => m.concessionari.length > 0)
    console.log(`📊 Riepilogo: ${motoConConcessionari.length} moto con concessionari su ${motosWithConcessionari.length} totali`)
    if (marca) {
      const motoMarca = motosWithConcessionari.filter(m => m.marca === marca)
      const motoMarcaConConc = motoMarca.filter(m => m.concessionari.length > 0)
      console.log(`📊 Moto ${marca}: ${motoMarcaConConc.length} con concessionari su ${motoMarca.length} totali`)
    }
    
    // Se c'è un filtro di localizzazione, filtra SOLO le moto che hanno almeno un concessionario corrispondente
    // Se non abbiamo dati di concessionari (linkRows vuoto o fetch fallita), NON filtrare: restituiamo tutte le moto
    let filteredMotos = motosWithConcessionari
    let totalBeforePagination = filteredMotos.length
    
    if (hasLocationFilter) {
      filteredMotos = motosWithConcessionari.filter(moto => {
        if (!moto.concessionari || moto.concessionari.length === 0) return false
        
        // Filtro provincia (case-insensitive)
        if (provincia) {
          const provinciaFiltro = provincia.trim().toLowerCase()
          const hasMatchingProvincia = moto.concessionari.some(c => {
            const provinciaValue = (c.provincia || '').toString().trim().toLowerCase()
            return provinciaValue === provinciaFiltro
          })
          if (!hasMatchingProvincia) {
            return false
          }
        }
        
        return true
      })
      
      // Salva il total PRIMA della paginazione (per calcolare hasMore correttamente)
      totalBeforePagination = filteredMotos.length
      
      // Se abbiamo caricato più moto per il filtro di localizzazione, applica la paginazione DOPO il filtro
      if (needsPostFilterPagination) {
        const startIndex = offset
        const endIndex = offset + limit
        filteredMotos = filteredMotos.slice(startIndex, endIndex)
        console.log(`🔍 Filtro localizzazione: ${motosWithConcessionari.length} moto totali caricate, ${totalBeforePagination} dopo filtro, ${filteredMotos.length} dopo paginazione (offset: ${offset}, limit: ${limit})`)
      }
    }
    // Senza filtro di localizzazione: restituisci TUTTE le moto (anche senza concessionari)
    
    // Calcola total e hasMore correttamente
    let total: number
    let hasMore: boolean
    
    if (hasLocationFilter && needsPostFilterPagination) {
      // Per il filtro di localizzazione, il total è il numero di moto filtrate (prima della paginazione)
      total = totalBeforePagination
      hasMore = (offset + limit) < total
    } else if (limit < 10000) {
      total = count || filteredMotos.length
      hasMore = (offset + limit) < total
    } else {
      total = filteredMotos.length
      hasMore = false
    }
    
    console.log(`✅ Restituisco ${filteredMotos.length} moto (total: ${total}, hasMore: ${hasMore})`)
    
    const response = {
      data: filteredMotos,
      total,
      page: limit < 10000 ? page : 1,
      limit: limit < 10000 ? limit : filteredMotos.length,
      hasMore
    }
    
    console.log('📤 Formato risposta:', { 
      hasData: !!response.data, 
      dataLength: Array.isArray(response.data) ? response.data.length : 'non-array',
      total: response.total,
      page: response.page,
      limit: response.limit
    })
    
    return response
    
  } catch (error: any) {
    console.error('❌ Errore API motos:', error)
    console.error('❌ Stack trace:', error.stack)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message || String(error)
    })
  }
})
