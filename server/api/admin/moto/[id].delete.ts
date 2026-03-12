import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const supabase = getSupabaseServiceClient()
  const { error: linkError } = await supabase.from('moto_concessionari').delete().eq('moto_id', id)
  if (linkError) {
    console.warn('moto_concessionari delete warning:', linkError)
  }
  const { error } = await supabase.from('moto').delete().eq('id', id)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return { success: true }
})
