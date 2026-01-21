import { createClient } from '@supabase/supabase-js'
import { normalizeSlug, getConcessionarioIdFromSlugOrId } from '../../utils/concessionarioSlug'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

const supabase = createClient(supabaseUrl, supabaseKey)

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
      .select('id, nome, citta, provincia, via, telefono, email, status')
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

    // Recupera rating medio e numero recensioni da google_places_cache (non più da recensioni_concessionari)
    let numeroRecensioni = 0
    let ratingMedio = 0
    
    // Cerca nella cache Google Places
    const { data: googleCache, error: cacheError } = await supabaseServiceRole
      .from('google_places_cache')
      .select('rating_medio, numero_recensioni')
      .eq('concessionario_id', concessionarioId)
      .maybeSingle()
    
    if (cacheError) {
      // Se c'è un errore (non PGRST205), logga ma continua
      if (cacheError.code !== 'PGRST205') {
        console.warn('⚠️ Errore recupero cache Google Places:', cacheError.message)
      }
    } else if (googleCache) {
      // Usa i dati dalla cache Google Places
      ratingMedio = googleCache.rating_medio !== null && googleCache.rating_medio !== undefined 
        ? googleCache.rating_medio 
        : 0
      numeroRecensioni = googleCache.numero_recensioni !== null && googleCache.numero_recensioni !== undefined 
        ? googleCache.numero_recensioni 
        : 0
    }

    const concessionarioSlug = normalizeSlug(concessionario.nome)

    return {
      id: concessionario.id,
      nome: concessionario.nome,
      slug: concessionarioSlug,
      citta: concessionario.citta,
      provincia: concessionario.provincia,
      via: concessionario.via,
      telefono: concessionario.telefono,
      email: concessionario.email,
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









