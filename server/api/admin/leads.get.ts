import { getQuery } from 'h3'
import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const query = getQuery(event)
  const limit = Math.min(parseInt(query.limit as string) || 50, 200)
  const offset = parseInt(query.offset as string) || 0
  const supabase = getSupabaseServiceClient()
  const { data: leads, error } = await supabase
    .from('lead')
    .select(`
      id,
      nome_cliente,
      email_cliente,
      telefono_cliente,
      tipo_richiesta,
      status,
      priorita,
      concessionario_id,
      moto_marca,
      moto_modello,
      created_at
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  const concessionarioIds = [...new Set((leads || []).map((l: any) => l.concessionario_id).filter(Boolean))]
  let concMap: Record<string, string> = {}
  if (concessionarioIds.length > 0) {
    const { data: concList } = await supabase
      .from('concessionari')
      .select('id, nome')
      .in('id', concessionarioIds)
    concMap = (concList || []).reduce((acc: Record<string, string>, c: any) => {
      acc[c.id] = c.nome || ''
      return acc
    }, {})
  }
  const list = (leads || []).map((l: any) => ({
    ...l,
    concessionario_nome: l.concessionario_id ? concMap[l.concessionario_id] || null : null
  }))
  const countRes = await supabase.from('lead').select('id', { count: 'exact', head: true })
  const total = countRes.count ?? list.length
  return { data: list, total, limit, offset }
})
