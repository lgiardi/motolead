import { getSupabaseClient } from '~/server/utils/supabase'

const supabase = getSupabaseClient()

export default defineEventHandler(async (event) => {
  try {
    const concessionarioId = getRouterParam(event, 'concessionarioId')

    if (!concessionarioId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ID concessionario richiesto.'
      })
    }

    // Tabella recensioni_concessionari non esiste più - usiamo solo dati Google Places
    // Le recensioni vengono ora solo da google_places_cache tramite l'endpoint by-slug
    // Questo endpoint restituisce sempre valori vuoti perché le recensioni sono su Google Maps
    return {
      recensioni: [],
      rating_medio: 0,
      numero_recensioni: 0,
      message: 'Le recensioni sono disponibili su Google Maps. Usa i dati da google_places_cache.'
    }
  } catch (error: any) {
    console.error('Errore API recensioni:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel recupero delle recensioni.'
    })
  }
})









