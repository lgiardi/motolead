import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { mapGoogleCacheRowToConcessionarioGeo } from '~/server/utils/mapGoogleCacheRowToConcessionarioGeo'

export default defineEventHandler(async (event) => {
  const body = await readBody(event) as { user_id?: string; cache_id?: string }
  const userId = typeof body?.user_id === 'string' ? body.user_id.trim() : ''
  const cacheId = typeof body?.cache_id === 'string' ? body.cache_id.trim() : ''
  if (!userId || !cacheId) {
    throw createError({ statusCode: 400, statusMessage: 'user_id e cache_id obbligatori' })
  }

  const supabase = getSupabaseServiceClient()

  const { data: dealer, error: dErr } = await supabase
    .from('concessionari')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (dErr || !dealer) {
    throw createError({ statusCode: 403, statusMessage: 'Concessionario non trovato' })
  }

  const { data: cacheRow, error: cacheErr } = await supabase
    .from('google_places_cache')
    .select('id, indirizzo_completo, citta, provincia, cap')
    .eq('id', cacheId)
    .maybeSingle()

  if (cacheErr) {
    throw createError({ statusCode: 500, statusMessage: cacheErr.message })
  }
  if (!cacheRow) {
    throw createError({ statusCode: 404, statusMessage: 'Riga cache non trovata' })
  }

  const geo = mapGoogleCacheRowToConcessionarioGeo(cacheRow)

  const { data: updated, error: updErr } = await supabase
    .from('concessionari')
    .update(geo)
    .eq('user_id', userId)
    .select()
    .maybeSingle()

  if (updErr) {
    throw createError({ statusCode: 500, statusMessage: updErr.message })
  }
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Aggiornamento non riuscito' })
  }

  return { success: true, data: updated, geo }
})
