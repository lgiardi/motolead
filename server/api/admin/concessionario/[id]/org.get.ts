import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()

  const { data: conc, error: ce } = await supabase.from('concessionari').select('*').eq('id', id).single()
  if (ce || !conc) {
    throw createError({ statusCode: 404, statusMessage: ce?.message || 'Concessionario non trovato' })
  }

  let org: Record<string, unknown> | null = null
  if (conc.organizzazione_id) {
    const { data: o } = await supabase
      .from('concessionario_organizzazioni')
      .select('*')
      .eq('id', conc.organizzazione_id)
      .maybeSingle()
    org = o as Record<string, unknown> | null
  }
  if (!org && conc.user_id) {
    const { data: o } = await supabase
      .from('concessionario_organizzazioni')
      .select('*')
      .eq('user_id', conc.user_id)
      .maybeSingle()
    org = o as Record<string, unknown> | null
  }

  return {
    concessionario: conc,
    organizzazione: org,
    organizzazione_id: conc.organizzazione_id || org?.id || null,
    fatturazione: {
      fatt_via: org?.fatt_via ?? null,
      fatt_numero_civico: org?.fatt_numero_civico ?? null,
      fatt_cap: org?.fatt_cap ?? null,
      fatt_citta: org?.fatt_citta ?? null,
      fatt_provincia: org?.fatt_provincia ?? null,
      fatt_regione: org?.fatt_regione ?? null
    }
  }
})
