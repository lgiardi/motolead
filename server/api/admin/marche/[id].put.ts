import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event)
  const { marca, nome, logo_marca, logo_url } = body || {}
  const supabase = getSupabaseServiceClient()
  const marcaKey = decodeURIComponent(id)
  const updates: Record<string, unknown> = {}
  // La tabella marche ha la colonna 'marca', non 'nome'
  const nuovoNome = (marca ?? nome ?? '').toString().trim()
  if (nuovoNome) updates.marca = nuovoNome
  if (logo_marca !== undefined) updates.logo_marca = logo_marca
  if (logo_url !== undefined) updates.logo_url = logo_url
  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }
  const { data, error } = await supabase
    .from('marche')
    .update(updates)
    .eq('marca', marcaKey)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
