import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

function normalizeSlug (s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/(^-|-$)/g, '') || 'moto'
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const { slug, nome, ordine, attivo } = body || {}
  const nomeVal = (nome || '').toString().trim()
  if (!nomeVal) {
    throw createError({ statusCode: 400, statusMessage: 'Nome obbligatorio' })
  }
  const slugManual = (slug || '').toString().trim()
  const slugVal = normalizeSlug(slugManual || nomeVal)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('categorie_moto')
    .insert({
      slug: slugVal,
      nome: nomeVal,
      ordine: Number(ordine) || 0,
      attivo: attivo !== false,
      updated_at: new Date().toISOString()
    })
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
