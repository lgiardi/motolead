import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { slugifyServizioCatalogo } from '~/server/utils/slugifyServizioCatalogo'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event)
  const { nome, slug: slugBody, categoria, descrizione_breve, icona } = body || {}
  const supabase = getSupabaseServiceClient()
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

  if (nome !== undefined) {
    const v = String(nome).trim()
    if (!v) throw createError({ statusCode: 400, statusMessage: 'Nome non valido' })
    updates.nome = v
  }
  if (categoria !== undefined) {
    const v = String(categoria).trim()
    if (!v) throw createError({ statusCode: 400, statusMessage: 'Categoria non valida' })
    updates.categoria = v
  }
  if (slugBody !== undefined) {
    const v = slugifyServizioCatalogo(String(slugBody))
    if (!v) throw createError({ statusCode: 400, statusMessage: 'Slug non valido' })
    updates.slug = v
  }
  if (descrizione_breve !== undefined) {
    updates.descrizione_breve = descrizione_breve == null || String(descrizione_breve).trim() === ''
      ? null
      : String(descrizione_breve).trim()
  }
  if (icona !== undefined) {
    updates.icona = icona == null || String(icona).trim() === '' ? null : String(icona).trim()
  }

  if (Object.keys(updates).length <= 1) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }

  const { data, error } = await supabase
    .from('servizi_catalogo')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    if (error.code === '23505' || error.message?.includes('unique')) {
      throw createError({ statusCode: 409, statusMessage: 'Nome o slug già esistente' })
    }
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
