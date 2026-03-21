import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { formatCacheRowsForAutofillUi, searchGooglePlacesCacheRows, sanitizePlacesSearchQuery } from '~/server/utils/placesAutofillCacheSearch'

export default defineEventHandler(async (event) => {
  const body = await readBody(event) as { user_id?: string; q?: string; citta?: string }
  const userId = typeof body?.user_id === 'string' ? body.user_id.trim() : ''
  if (!userId) {
    throw createError({ statusCode: 400, statusMessage: 'user_id obbligatorio' })
  }

  const { data: dealer, error: dErr } = await getSupabaseServiceClient()
    .from('concessionari')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (dErr || !dealer) {
    throw createError({ statusCode: 403, statusMessage: 'Concessionario non trovato per questo utente' })
  }

  const rawQ = typeof body?.q === 'string' ? body.q : ''
  const q = sanitizePlacesSearchQuery(rawQ)
  if (q.length < 2) {
    return { success: true, results: [], message: 'Inserisci almeno 2 caratteri' }
  }

  const config = useRuntimeConfig()
  const source = (config.placesAutofillSource as string) || process.env.NUXT_PLACES_AUTOFILL_SOURCE || 'cache'
  if (source !== 'cache') {
    throw createError({
      statusCode: 501,
      statusMessage: 'Modalità live non ancora abilitata. Usa NUXT_PLACES_AUTOFILL_SOURCE=cache.'
    })
  }

  const supabase = getSupabaseServiceClient()
  const cittaExtra = typeof body?.citta === 'string' ? body.citta : undefined
  const { rows, error } = await searchGooglePlacesCacheRows(supabase, q, cittaExtra)

  if (error) {
    console.error('[dealer places-autofill search]', error)
    throw createError({ statusCode: 500, statusMessage: (error as Error).message })
  }

  return { success: true, results: formatCacheRowsForAutofillUi(rows), source: 'cache' }
})
