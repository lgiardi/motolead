import { createClient } from '@supabase/supabase-js'
import { normalizeSlug, getConcessionarioIdFromSlugOrId } from '../../utils/concessionarioSlug'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

const supabase = createClient(supabaseUrl, supabaseKey)

function safeJsonParse(value: any, fallback: any = null) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string') {
    try {
      return JSON.parse(value)
    } catch (e) {
      return fallback
    }
  }
  return value
}

function normalizeText(value: any): string {
  if (!value) return ''
  return String(value).trim().toLowerCase()
}

// Client separato con SERVICE_ROLE_KEY per leggere la cache Google Places
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY 
  ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    })
  : supabase // Fallback a ANON_KEY se SERVICE_ROLE_KEY non disponibile

export default defineEventHandler(async (event) => {
  try {
    const slugOrId = getRouterParam(event, 'slug')

    if (!slugOrId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug o ID concessionario richiesto.'
      })
    }

    // Ottieni l'ID del concessionario dallo slug o ID
    const concessionarioId = await getConcessionarioIdFromSlugOrId(supabase, slugOrId)

    if (!concessionarioId) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Concessionario non trovato.'
      })
    }

    // Recupera info base del concessionario
    const { data: concessionario, error } = await supabase
      .from('concessionari')
      .select('id, nome, citta, provincia, via, telefono, email, status, marchi_trattati')
      .eq('id', concessionarioId)
      .single()

    if (error || !concessionario) {
      console.error('Errore recupero concessionario:', error)
      throw createError({
        statusCode: 404,
        statusMessage: 'Concessionario non trovato.'
      })
    }

    // Verifica che il concessionario sia attivo
    if (concessionario.status !== 'active') {
      throw createError({
        statusCode: 403,
        statusMessage: 'Concessionario non disponibile.'
      })
    }

    // Recupera rating medio e numero recensioni da google_places_cache_legacy
    let numeroRecensioni = 0
    let ratingMedio = 0
    let fotoUrls: any[] = []
    let ultimeRecensioni: any[] = []
    let indirizzoCompleto: string | null = null
    let orariApertura: any = null
    let telefonoLegacy: string | null = null
    let sitoWeb: string | null = null
    let googlePlaceId: string | null = null
    let coordinateLat: number | null = null
    let coordinateLng: number | null = null
    
    // Cerca nella cache Google Places legacy
    const { data: googleCache, error: cacheError } = await supabaseServiceRole
      .from('google_places_cache_legacy')
      .select('rating_medio, numero_recensioni, foto_urls, ultime_5_recensioni, indirizzo_completo, orari_apertura, telefono, sito_web, google_place_id, coordinate_lat, coordinate_lng')
      .eq('concessionario_id', concessionarioId)
      .maybeSingle()
    
    if (cacheError) {
      if (cacheError.code !== 'PGRST205') {
        console.warn('⚠️ Errore recupero cache Google Places legacy:', cacheError.message)
      }
    } else if (googleCache) {
      ratingMedio = googleCache.rating_medio !== null && googleCache.rating_medio !== undefined 
        ? googleCache.rating_medio 
        : 0
      numeroRecensioni = googleCache.numero_recensioni !== null && googleCache.numero_recensioni !== undefined 
        ? googleCache.numero_recensioni 
        : 0
      fotoUrls = Array.isArray(googleCache.foto_urls)
        ? googleCache.foto_urls
        : safeJsonParse(googleCache.foto_urls, [])
      ultimeRecensioni = Array.isArray(googleCache.ultime_5_recensioni)
        ? googleCache.ultime_5_recensioni
        : safeJsonParse(googleCache.ultime_5_recensioni, [])
      indirizzoCompleto = googleCache.indirizzo_completo || null
      orariApertura = safeJsonParse(googleCache.orari_apertura, null)
      telefonoLegacy = googleCache.telefono || null
      sitoWeb = googleCache.sito_web || null
      googlePlaceId = googleCache.google_place_id || null
      coordinateLat = googleCache.coordinate_lat || null
      coordinateLng = googleCache.coordinate_lng || null
    }

    // Recupera loghi marchi
    const { data: marcheData, error: marcheError } = await supabase
      .from('marche')
      .select('marca, logo_marca')

    if (marcheError) {
      console.warn('⚠️ Errore recupero marchi:', marcheError.message)
    }

    const marcheMap = new Map<string, any>()
    ;(marcheData || []).forEach((row: any) => {
      const key = normalizeText(row?.marca)
      if (key) {
        marcheMap.set(key, row)
      }
    })

    const marchiTrattati = Array.isArray(concessionario.marchi_trattati)
      ? concessionario.marchi_trattati
      : []
    const marchiLoghi = marchiTrattati
      .map((marca: string) => {
        const matched = marcheMap.get(normalizeText(marca))
        return {
          name: marca,
          logo_url: matched?.logo_marca || null
        }
      })
      .filter((item: any) => item.name)

    const concessionarioSlug = normalizeSlug(concessionario.nome)

    return {
      id: concessionario.id,
      nome: concessionario.nome,
      slug: concessionarioSlug,
      citta: concessionario.citta,
      provincia: concessionario.provincia,
      via: concessionario.via,
      telefono: telefonoLegacy || concessionario.telefono,
      email: concessionario.email,
      sito_web: sitoWeb,
      indirizzo_completo: indirizzoCompleto,
      orari_apertura: orariApertura,
      google_place_id: googlePlaceId,
      coordinate_lat: coordinateLat,
      coordinate_lng: coordinateLng,
      marchi_trattati: marchiTrattati,
      marchi_loghi: marchiLoghi,
      foto_urls: fotoUrls,
      testimonials: (ultimeRecensioni || []).map((item: any) => ({
        author: item?.autore || item?.nome || item?.author_name || 'Cliente soddisfatto',
        rating: Number(item?.voto ?? item?.rating ?? 5),
        content: item?.testo || item?.commento || '',
        date: item?.data || item?.date || null
      })),
      rating_medio: Math.round(ratingMedio * 10) / 10,
      numero_recensioni: numeroRecensioni
    }
  } catch (error: any) {
    console.error('Errore API concessionario:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel recupero del concessionario.'
    })
  }
})









