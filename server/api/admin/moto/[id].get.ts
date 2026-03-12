import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase.from('moto').select('*').eq('id', id).single()
  if (error) {
    throw createError({ statusCode: error.code === 'PGRST116' ? 404 : 500, statusMessage: error.message })
  }
  return data
})
