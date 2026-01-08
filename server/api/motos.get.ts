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
    
    console.log('🚀 API /api/motos chiamata con:', { page, limit, offset, query })
    
    // Filtri opzionali
    const categoria = query.categoria as string
    const marca = query.marca as string
    const modello = query.modello as string
    const allestimento = query.allestimento as string
    const citta = query.citta as string
    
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
    
    // Se c'è un filtro città, usa un limit temporaneo maggiore per caricare più moto prima di filtrare
    const effectiveLimit = citta ? 1000 : limit
    const needsPostFilterPagination = citta && limit < 10000
    
    if (limit >= 10000 || needsPostFilterPagination) {
      // Carica tutte le moto usando paginazione (Supabase max 1000 per query)
      const supabaseLimit = 1000
      let currentOffset = 0
      let hasMore = true
      
      // Se c'è un filtro città, carica solo 1000 moto (non tutte)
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
    
    // Se abbiamo caricato più moto per il filtro città, dobbiamo applicare il filtro e poi la paginazione
    let motosBeforeCityFilter = motos
    if (needsPostFilterPagination) {
      // Le moto sono già caricate (1000), ora dobbiamo applicare il filtro città dopo
      // e poi la paginazione. Questo verrà fatto dopo aver caricato i concessionari.
      console.log(`🔍 Filtro città attivo: caricate ${motos.length} moto per filtrare dopo`)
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
      console.log('🔍 Query params:', { page, limit, offset, categoria, marca, modello, allestimento, citta })
      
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
    
    // Query 2: Recupera TUTTI i collegamenti moto-concessionari per le moto caricate (in una singola query)
    const motoIds = motos.map(m => m.id.toString())
    // moto_id è UUID: una .in() con centinaia di UUID può far fallire la fetch per URL troppo lungo.
    // Quindi chunkiamo la richiesta per non superare i limiti.
    let linkRows: any[] = []
    const chunkSize = 75
    try {
      for (let i = 0; i < motoIds.length; i += chunkSize) {
        const chunk = motoIds.slice(i, i + chunkSize)
        const { data, error: linkError } = await supabase
          .from('moto_concessionari')
          .select('moto_id, concessionario_id, disponibile')
          .in('moto_id', chunk)
        
        if (linkError) {
          console.error('❌ Errore nel recupero collegamenti moto-concessionari (chunk):', linkError)
          continue
        }
        if (data && data.length) {
          linkRows.push(...data)
        }
      }
    } catch (linkErr) {
      // Se fallisce la fetch, prosegui comunque restituendo le moto senza concessionari
      console.error('❌ Errore fetch moto_concessionari, procedo senza collegamenti:', linkErr)
      linkRows = []
    }
    
    // Query 3: Recupera TUTTI i concessionari coinvolti (in una singola query)
    const concessionarioIds = [...new Set((linkRows || []).map(r => r.concessionario_id).filter(Boolean))]
    let concessionariById = new Map()
    
    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, nome, citta, provincia, telefono, email, status')
        .in('id', concessionarioIds)
        .eq('status', 'active')
      
      if (concError) {
        console.error('❌ Errore nel recupero concessionari:', concError)
      } else if (concessionari) {
        concessionariById = new Map(concessionari.map(c => [c.id, c]))
      }
    }
    
    // Mappa moto_id -> concessionari (in memoria, super veloce)
    const concessionariByMotoId = new Map()
    if (linkRows && linkRows.length > 0) {
      linkRows.forEach(item => {
        const conc = item.concessionario_id ? concessionariById.get(item.concessionario_id) : null
        if (!conc) return
        
        const isDisponibile = item.disponibile !== false
        if (!isDisponibile) return
        
        // NON applicare il filtro città qui - aggiungi TUTTI i concessionari alla mappa
        // Il filtro città verrà applicato dopo nel filtro finale delle moto (righe 350-356)
        // Questo garantisce che tutte le moto con concessionari nella città selezionata vengano mostrate
        
        const motoId = item.moto_id?.toString()
        if (!motoId) return
        
        if (!concessionariByMotoId.has(motoId)) {
          concessionariByMotoId.set(motoId, [])
        }
        
        // Valida che la città sia presente
        if (conc.citta && conc.citta.trim() !== '') {
          concessionariByMotoId.get(motoId).push({
            _id: conc.id,
            id: conc.id,
            nome: conc.nome,
            citta: conc.citta.trim(),
            provincia: conc.provincia || null,
            telefono: conc.telefono || null,
            email: conc.email || null
          })
        }
      })
    }
    
    // Associa i concessionari alle moto
    // IMPORTANTE: Restituisci TUTTE le moto, anche quelle senza concessionari
    const motosWithConcessionari = motos.map((moto) => {
      const motoId = moto.id.toString()
      const concessionari = concessionariByMotoId.get(motoId) || []
      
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
    
    // Se c'è un filtro città, filtra SOLO le moto che hanno almeno un concessionario in quella città
    // Se non abbiamo dati di concessionari (linkRows vuoto o fetch fallita), NON filtrare: restituiamo tutte le moto
    let filteredMotos = motosWithConcessionari
    let totalBeforePagination = filteredMotos.length
    
    if (citta) {
      const cittaFiltro = citta.trim().toLowerCase()
      filteredMotos = motosWithConcessionari.filter(moto => {
        if (!moto.concessionari || moto.concessionari.length === 0) return false
        return moto.concessionari.some(c => (c.citta || '').trim().toLowerCase() === cittaFiltro)
      })
      
      // Salva il total PRIMA della paginazione (per calcolare hasMore correttamente)
      totalBeforePagination = filteredMotos.length
      
      // Se abbiamo caricato più moto per il filtro città, applica la paginazione DOPO il filtro
      if (needsPostFilterPagination) {
        const startIndex = offset
        const endIndex = offset + limit
        filteredMotos = filteredMotos.slice(startIndex, endIndex)
        console.log(`🔍 Filtro città: ${motosWithConcessionari.length} moto totali caricate, ${totalBeforePagination} dopo filtro città, ${filteredMotos.length} dopo paginazione (offset: ${offset}, limit: ${limit})`)
      }
    }
    // Senza filtro città: restituisci TUTTE le moto (anche senza concessionari)
    
    // Calcola total e hasMore correttamente
    let total: number
    let hasMore: boolean
    
    if (citta && needsPostFilterPagination) {
      // Per il filtro città, il total è il numero di moto filtrate (prima della paginazione)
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
    
    return {
      data: filteredMotos,
      total,
      page: limit < 10000 ? page : 1,
      limit: limit < 10000 ? limit : filteredMotos.length,
      hasMore
    }
    
  } catch (error) {
    console.error('Errore API motos:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message
    })
  }
})
