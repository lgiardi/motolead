import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  // select('*') evita errori se in DB non sono ancora migrate tutte le colonne opzionali
  const { data, error } = await supabase
    .from('concessionari')
    .select('*')
    .order('nome')
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data ?? []
})
