import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

/** Lista catalogo servizi (tabella `servizi_catalogo`): ciò che i concessionari possono pubblicare. */
export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('servizi_catalogo')
    .select('*')
    .order('categoria', { ascending: true })
    .order('nome', { ascending: true })
  if (error) {
    console.error('[admin servizi-catalogo.get]', error)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return Array.isArray(data) ? data : []
})
