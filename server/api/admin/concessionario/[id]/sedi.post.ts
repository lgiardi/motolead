import { requireSuperadmin } from '~/server/utils/adminAuth'
import { deriveMarcheListeFromConfig, parseMarcheConfigInput } from '~/server/utils/parseMarcheConfig'
import { ensureOrgForConcessionario } from '~/server/utils/ensureOrgForConcessionario'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

function trim (v: unknown): string | null {
  if (v == null || v === '') return null
  const s = String(v).trim()
  return s === '' ? null : s
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const concId = getRouterParam(event, 'id')
  if (!concId) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const supabase = getSupabaseServiceClient()

  const { orgId, error } = await ensureOrgForConcessionario(supabase, concId)
  if (error || !orgId) {
    throw createError({ statusCode: 400, statusMessage: error || 'Organizzazione non disponibile' })
  }

  const offreV = body.offre_vendita !== false
  const offreA = body.offre_assistenza !== false
  if (!offreV && !offreA) {
    throw createError({ statusCode: 400, statusMessage: 'Indica almeno vendita e/o assistenza per la sede' })
  }

  let marche_config = parseMarcheConfigInput(body.marche_config)
  const derived = deriveMarcheListeFromConfig(marche_config)

  const row = {
    organizzazione_id: orgId,
    legacy_concessionario_id: null as null,
    nome: trim(body.nome),
    via: trim(body.via),
    cap: trim(body.cap),
    citta: trim(body.citta),
    provincia: trim(body.provincia),
    regione: trim(body.regione),
    numero_civico: trim(body.numero_civico),
    telefono: trim(body.telefono),
    prefisso_telefono: trim(body.prefisso_telefono),
    offre_vendita: offreV,
    offre_assistenza: offreA,
    marche_config,
    marche_ufficiali: derived.marche_ufficiali,
    marche_selezionate: derived.marche_selezionate,
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  }

  const { data, error: ins } = await supabase.from('concessionario_sedi').insert(row).select('*').single()
  if (ins) throw createError({ statusCode: 500, statusMessage: ins.message })
  return data
})
