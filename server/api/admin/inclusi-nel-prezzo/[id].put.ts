import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event)
  const { label, ordine, attivo } = body || {}
  const supabase = getSupabaseServiceClient()
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (label !== undefined) updates.label = label.toString().trim()
  if (ordine !== undefined) updates.ordine = Number(ordine) || 0
  if (attivo !== undefined) updates.attivo = attivo !== false
  if (Object.keys(updates).length <= 1) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }
  const { data, error } = await supabase
    .from('inclusi_nel_prezzo')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
