import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
const supabase = createClient(supabaseUrl, supabaseKey)

export default async (event) => {
  try {
    const query = getQuery(event)
    const nomeConcessionario = query.nome as string || 'VELMOTOR 2000'
    
    console.log(`🔍 Cercando concessionario: "${nomeConcessionario}"`)
    
    // 1. Trova il concessionario per nome
    const { data: concessionari, error: concError } = await supabase
      .from('concessionari')
      .select('id, nome, ragione_sociale')
      .ilike('nome', `%${nomeConcessionario}%`)
      .limit(5)
    
    if (concError) {
      return {
        error: 'Errore nel recupero concessionari',
        details: concError
      }
    }
    
    if (!concessionari || concessionari.length === 0) {
      return {
        message: `Nessun concessionario trovato con nome "${nomeConcessionario}"`,
        suggestion: 'Verifica il nome esatto nella tabella concessionari'
      }
    }
    
    const results = []
    
    for (const conc of concessionari) {
      console.log(`\n📋 Concessionario trovato:`, {
        id: conc.id,
        nome: conc.nome,
        ragione_sociale: conc.ragione_sociale
      })
      
      // 2. Cerca nella cache Google Places
      const { data: cacheData, error: cacheError } = await supabase
        .from('google_places_cache')
        .select('*')
        .eq('concessionario_id', conc.id)
        .maybeSingle()
      
      if (cacheError) {
        results.push({
          concessionario: {
            id: conc.id,
            nome: conc.nome,
            ragione_sociale: conc.ragione_sociale
          },
          error: 'Errore nel recupero cache',
          details: cacheError
        })
        continue
      }
      
      if (!cacheData) {
        results.push({
          concessionario: {
            id: conc.id,
            nome: conc.nome,
            ragione_sociale: conc.ragione_sociale
          },
          cache: null,
          message: '❌ Nessun record nella tabella google_places_cache',
          suggestion: 'Esegui batch-enrich per questo concessionario'
        })
        continue
      }
      
      // 3. Analizza i dati nella cache
      const hasRating = cacheData.rating_medio !== null && cacheData.rating_medio !== undefined
      const hasRecensioni = cacheData.numero_recensioni !== null && cacheData.numero_recensioni !== undefined
      const hasTelefono = !!cacheData.telefono
      const hasIndirizzo = !!cacheData.indirizzo_completo
      const hasCoordinate = cacheData.coordinate_lat !== null && cacheData.coordinate_lng !== null
      
      results.push({
        concessionario: {
          id: conc.id,
          nome: conc.nome,
          ragione_sociale: conc.ragione_sociale
        },
        cache: {
          id: cacheData.id,
          concessionario_id: cacheData.concessionario_id,
          stato: cacheData.stato,
          ultimo_aggiornamento: cacheData.ultimo_aggiornamento,
          errore: cacheData.errore
        },
        dati: {
          rating_medio: cacheData.rating_medio !== null && cacheData.rating_medio !== undefined 
            ? `${cacheData.rating_medio} ✅` 
            : '❌ NULL',
          numero_recensioni: cacheData.numero_recensioni !== null && cacheData.numero_recensioni !== undefined 
            ? `${cacheData.numero_recensioni} ✅` 
            : '❌ NULL',
          telefono: cacheData.telefono ? `${cacheData.telefono} ✅` : '❌ NULL',
          email: cacheData.email || '❌ NULL',
          sito_web: cacheData.sito_web || '❌ NULL',
          indirizzo_completo: cacheData.indirizzo_completo 
            ? `"${cacheData.indirizzo_completo}" ✅` 
            : '❌ NULL',
          citta: cacheData.citta || '❌ NULL',
          provincia: cacheData.provincia || '❌ NULL',
          cap: cacheData.cap || '❌ NULL',
          coordinate_lat: cacheData.coordinate_lat || '❌ NULL',
          coordinate_lng: cacheData.coordinate_lng || '❌ NULL',
          google_place_id: cacheData.google_place_id || '❌ NULL',
          foto_urls: cacheData.foto_urls ? (Array.isArray(cacheData.foto_urls) ? `${cacheData.foto_urls.length} foto ✅` : 'non array') : 'nessuna',
          orari_apertura: cacheData.orari_apertura ? 'presenti ✅' : '❌ NULL'
        },
        summary: {
          hasRating,
          hasRecensioni,
          hasTelefono,
          hasIndirizzo,
          hasCoordinate,
          datiCompleti: hasRating && hasTelefono && hasIndirizzo && hasCoordinate
        }
      })
    }
    
    return {
      message: `Trovati ${results.length} concessionario/i`,
      results
    }
    
  } catch (error: any) {
    return {
      error: 'Errore generico',
      details: error.message
    }
  }
}
