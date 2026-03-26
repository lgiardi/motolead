import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

/** API admin: lista completa (anche attivo=false) */
export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('inclusi_nel_prezzo')
    .select('*')
    .order('ordine', { ascending: true })
  if (error) {
    console.error('[admin inclusi-nel-prezzo.get]', error)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return Array.isArray(data) ? data : []
})
