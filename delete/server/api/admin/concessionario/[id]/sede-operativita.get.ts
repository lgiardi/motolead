import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('concessionario_sedi')
    .select('offre_vendita, offre_assistenza')
    .eq('legacy_concessionario_id', id)
    .maybeSingle()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  if (!data) {
    return { offre_vendita: true, offre_assistenza: true }
  }
  return {
    offre_vendita: data.offre_vendita !== false,
    offre_assistenza: data.offre_assistenza !== false
  }
})
