import { createError, defineEventHandler } from 'h3'
import { getSupabaseClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  try {

    const supabase = getSupabaseClient()

    // Ottieni il catalogo moto usate
    const { data: catalogo, error } = await supabase
      .from('moto_usate_catalogo')
      .select('*')
      .order('marca', { ascending: true })
      .order('modello', { ascending: true })

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore nel caricamento del catalogo: ' + error.message
      })
    }

    return {
      success: true,
      data: catalogo || []
    }

  } catch (error) {
    console.error('Errore API moto-usate-catalogo:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore interno del server'
    })
  }
})
