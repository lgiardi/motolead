import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { requireBearerUser } from '~/server/utils/dealerAuth'
import { syncConcessionarioToOrgSede } from '~/server/utils/syncConcessionarioOrgSede'

function trimStr(v: unknown): string | null {
  if (v == null || v === '') return null
  const s = String(v).trim()
  return s === '' ? null : s
}

/**
 * Secondo step onboarding: crea riga concessionari + sede (sync org/sedi).
 */
export default defineEventHandler(async (event) => {
  const user = await requireBearerUser(event)
  const body = await readBody(event).catch(() => ({}))
  const supabase = getSupabaseServiceClient()

  const nome = trimStr(body.nome) || trimStr(body.nome_sede) || 'Sede principale'
  const citta = trimStr(body.citta)
  const provincia = trimStr(body.provincia)
  const via = trimStr(body.via)
  const cap = trimStr(body.cap)
  const regione = trimStr(body.regione)
  const numero_civico = trimStr(body.numero_civico)
  const telefono = trimStr(body.telefono)
  const prefisso_telefono = trimStr(body.prefisso_telefono)
  const tipo =
    body.tipo_concessionario === 'ufficiale' ||
    body.tipo_concessionario === 'multimarca' ||
    body.tipo_concessionario === 'selezionato'
      ? body.tipo_concessionario
      : null

  if (!citta || !provincia) {
    throw createError({ statusCode: 400, statusMessage: 'Città e provincia sono obbligatorie' })
  }

  const { data: org } = await supabase
    .from('concessionario_organizzazioni')
    .select('id, email, nome')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!org?.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Completa prima la registrazione account o ricarica la pagina.',
    })
  }

  const { data: existingConc } = await supabase
    .from('concessionari')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (existingConc?.id) {
    throw createError({ statusCode: 400, statusMessage: 'Profilo concessionario già completato' })
  }

  const emailPub = trimStr(user.email) || (org as { email?: string }).email || 'noreply@placeholder.local'

  const row = {
    id: user.id,
    user_id: user.id,
    nome,
    email: emailPub,
    citta,
    provincia,
    via: via || null,
    cap: cap || null,
    regione: regione || null,
    numero_civico: numero_civico || null,
    telefono: telefono || null,
    prefisso_telefono: prefisso_telefono || null,
    tipo_concessionario: tipo,
    status: 'pending' as const,
    organizzazione_id: org.id,
    marche_ufficiali: Array.isArray(body.marche_ufficiali) ? body.marche_ufficiali : [],
    marche_selezionate: Array.isArray(body.marche_selezionate) ? body.marche_selezionate : [],
  }

  const { data: conc, error: insErr } = await supabase.from('concessionari').insert(row).select().single()

  if (insErr) {
    throw createError({ statusCode: 500, statusMessage: insErr.message })
  }

  await syncConcessionarioToOrgSede(supabase, conc)

  return { success: true, data: conc }
})
