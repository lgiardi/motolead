import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const { chiave, label, ordine, attivo } = body || {}
  const chiaveVal = (chiave || '').toString().trim()
  const labelVal = (label || '').toString().trim()
  if (!chiaveVal || !labelVal) {
    throw createError({ statusCode: 400, statusMessage: 'Chiave e label obbligatori' })
  }
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('inclusi_nel_prezzo')
    .insert({
      chiave: chiaveVal,
      label: labelVal,
      ordine: Number(ordine) || 0,
      attivo: attivo !== false
    })
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
