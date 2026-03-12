import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event).catch(() => ({}))
  const deleteAccount = !!body?.deleteAccount
  const supabase = getSupabaseServiceClient()

  let userId: string | null = null
  if (deleteAccount) {
    const { data: row } = await supabase.from('concessionari').select('user_id').eq('id', id).single()
    userId = row?.user_id ?? null
  }

  const { error: linkError } = await supabase.from('moto_concessionari').delete().eq('concessionario_id', id)
  if (linkError) console.warn('moto_concessionari delete warning:', linkError)
  const { error } = await supabase.from('concessionari').delete().eq('id', id)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (deleteAccount && userId) {
    const { error: authErr } = await supabase.auth.admin.deleteUser(userId)
    if (authErr) console.warn('auth.admin.deleteUser warning:', authErr.message)
  }
  return { success: true }
})
