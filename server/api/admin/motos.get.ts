import { getQuery } from 'h3'
import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const query = getQuery(event)
  const limit = Math.min(parseInt(query.limit as string) || 50, 200)
  const offset = parseInt(query.offset as string) || 0
  const supabase = getSupabaseServiceClient()
  const { data, error, count } = await supabase
    .from('moto')
    .select('id, marca, modello, allestimento, categoria, cilindrata, prezzo, immagine_copertina, immagini_gallery, is_disponibile, is_promozione, descrizione_scheda', { count: 'exact' })
    .order('marca')
    .order('modello')
    .range(offset, offset + limit - 1)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  const total = count ?? (data?.length ?? 0)
  return { data: data ?? [], total, limit, offset }
})
