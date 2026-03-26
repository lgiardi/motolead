import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { formatCacheRowsForAutofillUi, searchGooglePlacesCacheRows, sanitizePlacesSearchQuery } from '~/server/utils/placesAutofillCacheSearch'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event) as { q?: string; citta?: string }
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
      statusMessage: 'Modalità live Places non ancora abilitata. Imposta NUXT_PLACES_AUTOFILL_SOURCE=cache.'
    })
  }

  const supabase = getSupabaseServiceClient()
  const cittaExtra = typeof body?.citta === 'string' ? body.citta : undefined
  const { rows, error } = await searchGooglePlacesCacheRows(supabase, q, cittaExtra)

  if (error) {
    console.error('[places-autofill search]', error)
    throw createError({ statusCode: 500, statusMessage: (error as Error).message })
  }

  return { success: true, results: formatCacheRowsForAutofillUi(rows), source: 'cache' }
})
