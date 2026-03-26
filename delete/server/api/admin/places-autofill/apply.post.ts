import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { mapGoogleCacheRowToConcessionarioGeo } from '~/server/utils/mapGoogleCacheRowToConcessionarioGeo'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event) as { concessionario_id?: string; cache_id?: string }
  const concessionarioId = typeof body?.concessionario_id === 'string' ? body.concessionario_id.trim() : ''
  const cacheId = typeof body?.cache_id === 'string' ? body.cache_id.trim() : ''
  if (!concessionarioId || !cacheId) {
    throw createError({ statusCode: 400, statusMessage: 'concessionario_id e cache_id obbligatori' })
  }

  const supabase = getSupabaseServiceClient()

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
    .eq('id', concessionarioId)
    .select()
    .maybeSingle()

  if (updErr) {
    throw createError({ statusCode: 500, statusMessage: updErr.message })
  }
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Concessionario non trovato' })
  }

  return { success: true, data: updated, geo }
})
