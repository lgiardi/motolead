import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const updates: Record<string, unknown> = {}
  if (body.concessionario_id !== undefined) {
    updates.concessionario_id = body.concessionario_id || null
  }
  if (body.status !== undefined) updates.status = body.status
  if (body.priorita !== undefined) updates.priorita = body.priorita
  if (body.note_internal !== undefined) updates.note_internal = body.note_internal
  if (body.risposta_concessionario !== undefined) {
    updates.risposta_concessionario = body.risposta_concessionario
    if (!body.data_risposta) updates.data_risposta = new Date().toISOString()
  }
  if (body.data_risposta !== undefined) updates.data_risposta = body.data_risposta
  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('lead')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
