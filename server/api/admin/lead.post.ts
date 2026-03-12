import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const {
    nome_cliente,
    email_cliente,
    telefono_cliente,
    messaggio,
    tipo_richiesta = 'moto_nuova',
    concessionario_id
  } = body || {}
  if (!(nome_cliente && email_cliente)) {
    throw createError({ statusCode: 400, statusMessage: 'Nome e email cliente obbligatori' })
  }
  const supabase = getSupabaseServiceClient()
  const leadData = {
    nome_cliente: String(nome_cliente).trim(),
    email_cliente: String(email_cliente).trim(),
    telefono_cliente: telefono_cliente ? String(telefono_cliente).trim() : null,
    messaggio: messaggio ? String(messaggio).trim() : null,
    tipo_richiesta: tipo_richiesta || 'moto_nuova',
    status: 'nuovo',
    priorita: 'media',
    fonte: 'admin',
    concessionario_id: concessionario_id || null
  }
  const { data, error } = await supabase
    .from('lead')
    .insert(leadData)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
