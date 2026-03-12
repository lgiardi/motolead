import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('marche')
    .select('*')
    .order('marca')
  if (error) {
    console.error('[admin marche.get]', error)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  const rows = Array.isArray(data) ? data : []
  return rows.map((r: any) => ({
    marca: r.marca ?? r.nome ?? r.Marca ?? '',
    nome: r.nome ?? r.marca ?? r.Nome ?? '',
    logo_marca: r.logo_marca ?? r.logo_url ?? r.logo ?? null,
    logo_url: r.logo_url ?? r.logo_marca ?? null,
    id: r.id ?? r.marca ?? r.nome
  }))
})
