import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { slugifyServizioCatalogo } from '~/server/utils/slugifyServizioCatalogo'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const { nome, slug: slugBody, categoria, descrizione_breve, icona } = body || {}
  const nomeVal = (nome || '').toString().trim()
  const catVal = (categoria || '').toString().trim()
  if (!nomeVal || !catVal) {
    throw createError({ statusCode: 400, statusMessage: 'Nome e categoria obbligatori' })
  }
  let slug = (slugBody || '').toString().trim()
  if (!slug) slug = slugifyServizioCatalogo(nomeVal)
  else slug = slugifyServizioCatalogo(slug)

  const supabase = getSupabaseServiceClient()
  const desc = descrizione_breve != null ? String(descrizione_breve).trim() || null : null
  const icon = icona != null ? String(icona).trim() || null : null

  let attempt = 0
  let lastErr: { message: string } | null = null
  let baseSlug = slug
  while (attempt < 12) {
    const trySlug = attempt === 0 ? baseSlug : `${baseSlug}-${attempt}`
    const { data, error } = await supabase
      .from('servizi_catalogo')
      .insert({
        nome: nomeVal,
        slug: trySlug,
        categoria: catVal,
        descrizione_breve: desc,
        icona: icon,
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    if (!error) return data
    lastErr = error
    if (error.code === '23505' || error.message?.includes('unique')) {
      attempt++
      continue
    }
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  throw createError({
    statusCode: 409,
    statusMessage: lastErr?.message || 'Impossibile generare slug univoco'
  })
})
