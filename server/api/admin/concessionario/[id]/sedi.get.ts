import { requireSuperadmin } from '~/server/utils/adminAuth'
import { ensureOrgForConcessionario } from '~/server/utils/ensureOrgForConcessionario'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()

  const { orgId, error } = await ensureOrgForConcessionario(supabase, id)
  if (error || !orgId) {
    throw createError({ statusCode: 400, statusMessage: error || 'Organizzazione non disponibile' })
  }

  const { data, error: se } = await supabase
    .from('concessionario_sedi')
    .select('*')
    .eq('organizzazione_id', orgId)
    .order('created_at', { ascending: true })

  if (se) throw createError({ statusCode: 500, statusMessage: se.message })
  return { organizzazione_id: orgId, sedi: data ?? [] }
})
