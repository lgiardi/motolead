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
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event)
  const { slug, nome, ordine, attivo } = body || {}
  const supabase = getSupabaseServiceClient()

  const { data: existing, error: exErr } = await supabase
    .from('categorie_moto')
    .select('nome')
    .eq('id', id)
    .single()

  if (exErr || !existing) {
    throw createError({
      statusCode: exErr?.code === 'PGRST116' ? 404 : 500,
      statusMessage: exErr?.message || 'Categoria non trovata'
    })
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (nome !== undefined) {
    const nomeVal = String(nome).trim()
    if (!nomeVal) throw createError({ statusCode: 400, statusMessage: 'Nome non valido' })
    updates.nome = nomeVal
  }
  if (slug !== undefined) {
    const nomeRef = (typeof updates.nome === 'string' && updates.nome)
      ? updates.nome
      : String((existing as { nome?: string }).nome || '')
    updates.slug = normalizeSlug(String(slug).trim() || nomeRef)
  }
  if (ordine !== undefined) updates.ordine = Number(ordine) || 0
  if (attivo !== undefined) updates.attivo = attivo !== false

  const keys = Object.keys(updates).filter((k) => k !== 'updated_at')
  if (keys.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }

  const { data, error } = await supabase
    .from('categorie_moto')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
