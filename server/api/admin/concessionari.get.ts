import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('concessionari')
    .select('id, user_id, nome, email, citta, provincia, via, cap, status, ragione_sociale, telefono, prefisso_telefono, tipo_concessionario, marche_ufficiali, numero_civico, regione')
    .order('nome')
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data ?? []
})
