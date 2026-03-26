import { requireSuperadmin } from '~/server/utils/adminAuth'
import { ensureOrgForConcessionario } from '~/server/utils/ensureOrgForConcessionario'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const concId = getRouterParam(event, 'id')
  const sedeId = getRouterParam(event, 'sedeId')
  if (!concId || !sedeId) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()

  const { orgId, error: orgErr } = await ensureOrgForConcessionario(supabase, concId)
  if (orgErr || !orgId) {
    throw createError({ statusCode: 400, statusMessage: orgErr || 'Organizzazione non disponibile' })
  }

  const { data: sede, error: se } = await supabase.from('concessionario_sedi').select('*').eq('id', sedeId).single()
  if (se || !sede) throw createError({ statusCode: 404, statusMessage: se?.message || 'Sede non trovata' })
  if (sede.organizzazione_id !== orgId) {
    throw createError({ statusCode: 403, statusMessage: 'Sede non appartenente a questa organizzazione' })
  }

  if (sede.legacy_concessionario_id === concId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Non è possibile eliminare la sede principale collegata al concessionario. Rimuovi il concessionario o aggiungi altre sedi prima.'
    })
  }

  const { count, error: cntErr } = await supabase
    .from('concessionario_sedi')
    .select('*', { count: 'exact', head: true })
    .eq('organizzazione_id', orgId)
  if (cntErr) throw createError({ statusCode: 500, statusMessage: cntErr.message })
  if ((count ?? 0) <= 1) {
    throw createError({ statusCode: 400, statusMessage: 'È necessaria almeno una sede per organizzazione' })
  }

  const { error: del } = await supabase.from('concessionario_sedi').delete().eq('id', sedeId)
  if (del) throw createError({ statusCode: 500, statusMessage: del.message })
  return { ok: true }
})
