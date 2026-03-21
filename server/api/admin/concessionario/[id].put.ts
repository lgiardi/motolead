import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : ''
  if (newPassword && newPassword.length < 6) {
    throw createError({ statusCode: 400, statusMessage: 'La nuova password deve avere almeno 6 caratteri' })
  }
  const allowed = ['nome', 'email', 'citta', 'provincia', 'via', 'cap', 'status', 'ragione_sociale', 'telefono', 'prefisso_telefono', 'tipo_concessionario', 'marche_ufficiali', 'numero_civico', 'regione']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (body[key] === undefined) continue
    if (key === 'status') updates[key] = body[key] === 'active' ? 'active' : 'pending'
    else if (key === 'marche_ufficiali') updates[key] = Array.isArray(body[key]) ? body[key] : []
    else if (key === 'tipo_concessionario') updates[key] = (body[key] === 'ufficiale' || body[key] === 'multimarca' || body[key] === 'selezionato') ? body[key] : null
    else updates[key] = body[key] == null ? null : String(body[key]).trim()
  }
  if (Object.keys(updates).length === 0 && !newPassword) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }
  const supabase = getSupabaseServiceClient()
  if (newPassword) {
    const { error: pwdError } = await supabase.auth.admin.updateUserById(id, { password: newPassword })
    if (pwdError) throw createError({ statusCode: 500, statusMessage: `Errore aggiornamento password: ${pwdError.message}` })
  }
  if (Object.keys(updates).length === 0) {
    const { data: row, error: fetchError } = await supabase.from('concessionari').select('*').eq('id', id).single()
    if (fetchError) throw createError({ statusCode: 500, statusMessage: fetchError.message })
    return row
  }
  const { data, error } = await supabase
    .from('concessionari')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw createError({ statusCode: 500, statusMessage: error.message })
  return data
})
