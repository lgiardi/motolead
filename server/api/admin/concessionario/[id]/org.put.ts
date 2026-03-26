import { requireSuperadmin } from '~/server/utils/adminAuth'
import { ensureOrgForConcessionario } from '~/server/utils/ensureOrgForConcessionario'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { syncConcessionarioToOrgSede } from '~/server/utils/syncConcessionarioOrgSede'

function trim (v: unknown): string | null {
  if (v == null || v === '') return null
  const s = String(v).trim()
  return s === '' ? null : s
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const supabase = getSupabaseServiceClient()

  const { data: conc, error: ce } = await supabase.from('concessionari').select('*').eq('id', id).single()
  if (ce || !conc) {
    throw createError({ statusCode: 404, statusMessage: ce?.message || 'Concessionario non trovato' })
  }

  const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : ''
  if (newPassword && newPassword.length < 6) {
    throw createError({ statusCode: 400, statusMessage: 'La nuova password deve avere almeno 6 caratteri' })
  }
  if (newPassword) {
    const { error: pwdError } = await supabase.auth.admin.updateUserById(id, { password: newPassword })
    if (pwdError) throw createError({ statusCode: 500, statusMessage: `Errore aggiornamento password: ${pwdError.message}` })
  }

  const { orgId, error: orgErr } = await ensureOrgForConcessionario(supabase, id)
  if (orgErr || !orgId) {
    throw createError({ statusCode: 400, statusMessage: orgErr || 'Organizzazione non disponibile' })
  }

  const orgPatch: Record<string, unknown> = {
    updated_at: new Date().toISOString()
  }
  if (body.nome !== undefined) orgPatch.nome = trim(body.nome) || conc.nome
  if (body.email !== undefined) orgPatch.email = trim(body.email) || conc.email
  if (body.ragione_sociale !== undefined) orgPatch.ragione_sociale = trim(body.ragione_sociale)
  if (body.partita_iva !== undefined) orgPatch.partita_iva = trim(body.partita_iva)
  if (body.codice_rea !== undefined) orgPatch.codice_rea = trim(body.codice_rea)
  if (body.codice_sdi !== undefined) orgPatch.codice_sdi = trim(body.codice_sdi)
  if (body.fatt_via !== undefined) orgPatch.fatt_via = trim(body.fatt_via)
  if (body.fatt_numero_civico !== undefined) orgPatch.fatt_numero_civico = trim(body.fatt_numero_civico)
  if (body.fatt_cap !== undefined) orgPatch.fatt_cap = trim(body.fatt_cap)
  if (body.fatt_citta !== undefined) orgPatch.fatt_citta = trim(body.fatt_citta)
  if (body.fatt_provincia !== undefined) orgPatch.fatt_provincia = trim(body.fatt_provincia)
  if (body.fatt_regione !== undefined) orgPatch.fatt_regione = trim(body.fatt_regione)

  const { error: ou } = await supabase.from('concessionario_organizzazioni').update(orgPatch).eq('id', orgId)
  if (ou) throw createError({ statusCode: 500, statusMessage: ou.message })

  const concPatch: Record<string, unknown> = {}
  if (body.nome !== undefined) concPatch.nome = trim(body.nome) || conc.nome
  if (body.email !== undefined) concPatch.email = trim(body.email) || conc.email
  if (body.ragione_sociale !== undefined) concPatch.ragione_sociale = trim(body.ragione_sociale)
  if (body.partita_iva !== undefined) concPatch.partita_iva = trim(body.partita_iva)
  if (body.codice_rea !== undefined) concPatch.codice_rea = trim(body.codice_rea)
  if (body.codice_sdi !== undefined) concPatch.codice_sdi = trim(body.codice_sdi)
  if (body.tipo_concessionario !== undefined) {
    const t = body.tipo_concessionario
    concPatch.tipo_concessionario =
      t === 'ufficiale' || t === 'multimarca' || t === 'selezionato' ? t : null
  }
  if (body.status !== undefined) concPatch.status = body.status === 'active' ? 'active' : 'pending'
  if (body.telefono !== undefined) concPatch.telefono = trim(body.telefono)
  if (body.prefisso_telefono !== undefined) concPatch.prefisso_telefono = trim(body.prefisso_telefono)

  if (Object.keys(concPatch).length > 0) {
    const { error: cu } = await supabase.from('concessionari').update(concPatch).eq('id', id)
    if (cu) throw createError({ statusCode: 500, statusMessage: cu.message })
  }

  await supabase.from('concessionari').update({ organizzazione_id: orgId }).eq('id', id)

  const { data: conc2, error: c2e } = await supabase.from('concessionari').select('*').eq('id', id).single()
  if (c2e || !conc2) throw createError({ statusCode: 500, statusMessage: c2e?.message || 'Lettura fallita' })
  await syncConcessionarioToOrgSede(supabase, conc2 as any)

  const { data: orgRow } = await supabase.from('concessionario_organizzazioni').select('*').eq('id', orgId).single()
  return { concessionario: conc2, organizzazione: orgRow }
})
