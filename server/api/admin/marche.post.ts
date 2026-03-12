import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const { marca, nome, logo_marca, logo_url } = body || {}
  const name = (marca || nome || '').trim()
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Marca o nome obbligatorio' })
  }
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('marche')
    .insert({
      marca: name,
      nome: name,
      logo_marca: logo_marca || null,
      logo_url: logo_url || null
    })
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
