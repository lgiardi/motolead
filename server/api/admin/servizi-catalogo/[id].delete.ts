import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()

  const { count, error: cntErr } = await supabase
    .from('servizi_concessionari')
    .select('*', { count: 'exact', head: true })
    .eq('servizio_catalogo_id', id)

  if (cntErr) {
    throw createError({ statusCode: 500, statusMessage: cntErr.message })
  }
  if (count && count > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: `Impossibile eliminare: ${count} offerte concessionario sono ancora collegate. Disattivale dal pannello dealer o rimuovi prima i collegamenti.`
    })
  }

  const { error } = await supabase.from('servizi_catalogo').delete().eq('id', id)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return { success: true }
})
