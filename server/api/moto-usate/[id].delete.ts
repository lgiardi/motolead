import { createError, defineEventHandler, getRouterParam, getHeader } from 'h3'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  try {
    const motoId = getRouterParam(event, 'id')
    
    if (!motoId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ID moto mancante'
      })
    }


    const supabase = getSupabaseServiceClient()

    // Ottieni l'utente corrente dalla sessione
    const authHeader = getHeader(event, 'authorization')
    if (!authHeader) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Token di autenticazione mancante'
      })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Utente non autenticato'
      })
    }

    // Verifica che la moto esista e appartenga all'utente
    const { data: existingMoto, error: fetchError } = await supabase
      .from('moto_usate')
      .select('*')
      .eq('id', motoId)
      .eq('venditore_id', user.id)
      .single()

    if (fetchError || !existingMoto) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Moto non trovata o non autorizzato'
      })
    }

    // Elimina la moto usata
    const { error } = await supabase
      .from('moto_usate')
      .delete()
      .eq('id', motoId)
      .eq('venditore_id', user.id)

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore nell\'eliminazione della moto usata: ' + error.message
      })
    }

    return {
      success: true,
      message: 'Moto usata eliminata con successo!'
    }

  } catch (error) {
    console.error('Errore API moto-usate DELETE:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore interno del server'
    })
  }
})
