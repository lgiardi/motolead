import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
const supabase = createClient(supabaseUrl, supabaseKey)

export default async (event) => {
  try {
    // Recupera tutti i record dalla cache (specifica colonne esplicitamente)
    const { data: cacheRecords, error: cacheError } = await supabase
      .from('google_places_cache')
      .select('id, concessionario_id, nome_concessionario, rating_medio, numero_recensioni, telefono, email, sito_web, indirizzo_completo, citta, provincia, cap, coordinate_lat, coordinate_lng, google_place_id, stato, ultimo_aggiornamento, prossimo_aggiornamento, errore, foto_urls, orari_apertura')
      .order('ultimo_aggiornamento', { ascending: false })
    
    if (cacheError) {
      return {
        error: 'Errore nel recupero cache',
        details: cacheError
      }
    }
    
    if (!cacheRecords || cacheRecords.length === 0) {
      return {
        message: 'Nessun record nella cache google_places_cache',
        total: 0,
        records: []
      }
    }
    
    // Recupera i nomi dei concessionari
    const concessionarioIds = cacheRecords.map(c => c.concessionario_id).filter(Boolean)
    const { data: concessionari } = await supabase
      .from('concessionari')
      .select('id, nome, ragione_sociale')
      .in('id', concessionarioIds)
    
    const concessionariMap = new Map()
    if (concessionari) {
      concessionari.forEach(c => {
        concessionariMap.set(c.id, c)
      })
    }
    
    // Formatta i risultati
    const formattedRecords = cacheRecords.map(cache => {
      const concessionario = concessionariMap.get(cache.concessionario_id)
      // Nome del concessionario dalla ragione_sociale della tabella concessionari
      const nomeConcessionario = concessionario?.ragione_sociale || concessionario?.nome || 'N/A'
      
      return {
        cache_id: cache.id,
        concessionario_id: cache.concessionario_id,
        concessionario_nome: cache.nome_concessionario || nomeConcessionario, // Dalla cache o dalla ragione_sociale di concessionari
        concessionario_ragione_sociale: concessionario?.ragione_sociale || 'N/A',
        dati_google: {
          rating_medio: cache.rating_medio !== null && cache.rating_medio !== undefined ? cache.rating_medio : null,
          numero_recensioni: cache.numero_recensioni !== null && cache.numero_recensioni !== undefined ? cache.numero_recensioni : null,
          telefono: cache.telefono || null,
          email: cache.email || null,
          sito_web: cache.sito_web || null,
          indirizzo_completo: cache.indirizzo_completo || null,
          citta: cache.citta || null,
          provincia: cache.provincia || null,
          cap: cache.cap || null,
          coordinate_lat: cache.coordinate_lat || null,
          coordinate_lng: cache.coordinate_lng || null,
          google_place_id: cache.google_place_id || null,
          stato: cache.stato,
          ultimo_aggiornamento: cache.ultimo_aggiornamento
        },
        dati_completi: {
          hasRating: cache.rating_medio !== null && cache.rating_medio !== undefined,
          hasRecensioni: cache.numero_recensioni !== null && cache.numero_recensioni !== undefined && cache.numero_recensioni > 0,
          hasTelefono: !!cache.telefono,
          hasIndirizzo: !!cache.indirizzo_completo,
          hasCoordinate: cache.coordinate_lat !== null && cache.coordinate_lng !== null,
          hasGooglePlaceId: !!cache.google_place_id,
          completo: (cache.rating_medio !== null && cache.rating_medio !== undefined) && 
                    !!cache.telefono && 
                    !!cache.indirizzo_completo && 
                    cache.coordinate_lat !== null && 
                    cache.coordinate_lng !== null
        }
      }
    })
    
    // Statistiche
    const stats = {
      total: formattedRecords.length,
      con_rating: formattedRecords.filter(r => r.dati_completi.hasRating).length,
      con_recensioni: formattedRecords.filter(r => r.dati_completi.hasRecensioni).length,
      con_telefono: formattedRecords.filter(r => r.dati_completi.hasTelefono).length,
      con_indirizzo: formattedRecords.filter(r => r.dati_completi.hasIndirizzo).length,
      con_coordinate: formattedRecords.filter(r => r.dati_completi.hasCoordinate).length,
      completi: formattedRecords.filter(r => r.dati_completi.completo).length,
      stato_active: formattedRecords.filter(r => r.dati_google.stato === 'active').length,
      stato_not_found: formattedRecords.filter(r => r.dati_google.stato === 'not_found').length,
      stato_error: formattedRecords.filter(r => r.dati_google.stato === 'error').length
    }
    
    return {
      message: `Trovati ${formattedRecords.length} concessionari nella cache`,
      stats,
      records: formattedRecords
    }
    
  } catch (error: any) {
    return {
      error: 'Errore generico',
      details: error.message
    }
  }
}
