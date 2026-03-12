import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const {
    nome,
    email,
    citta,
    provincia,
    via,
    cap,
    status = 'pending',
    ragione_sociale,
    telefono,
    tipo_concessionario,
    marche_ufficiali
  } = body || {}
  if (!(nome && email)) {
    throw createError({ statusCode: 400, statusMessage: 'Nome e email obbligatori' })
  }
  const supabase = getSupabaseServiceClient()
  const row: Record<string, unknown> = {
    id: crypto.randomUUID(),
    nome: String(nome).trim(),
    email: String(email).trim(),
    citta: citta ? String(citta).trim() : null,
    provincia: provincia ? String(provincia).trim() : null,
    via: via ? String(via).trim() : null,
    cap: cap ? String(cap).trim() : null,
    status: status === 'active' ? 'active' : 'pending',
    ragione_sociale: ragione_sociale ? String(ragione_sociale).trim() : null,
    telefono: telefono ? String(telefono).trim() : null,
    tipo_concessionario: tipo_concessionario ? String(tipo_concessionario).trim() : null,
    marche_ufficiali: Array.isArray(marche_ufficiali) ? marche_ufficiali : []
  }
  const { data, error } = await supabase
    .from('concessionari')
    .insert(row)
    .select()
    .single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})
