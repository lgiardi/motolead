import { requireSuperadmin } from '~/server/utils/adminAuth'
import { deriveMarcheListeFromConfig, parseMarcheConfigInput } from '~/server/utils/parseMarcheConfig'
import { patchLegacySedeOperativita } from '~/server/utils/patchLegacySedeOperativita'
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
  const concId = getRouterParam(event, 'id')
  const sedeId = getRouterParam(event, 'sedeId')
  if (!concId || !sedeId) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const supabase = getSupabaseServiceClient()

  const { orgId, error: orgErr } = await ensureOrgForConcessionario(supabase, concId)
  if (orgErr || !orgId) {
    throw createError({ statusCode: 400, statusMessage: orgErr || 'Organizzazione non disponibile' })
  }

  const { data: sede, error: se } = await supabase.from('concessionario_sedi').select('*').eq('id', sedeId).single()
  if (se || !sede) throw createError({ statusCode: 404, statusMessage: se?.message || 'Sede non trovata' })
  if (sede.organizzazione_id !== orgId) {
    throw createError({ statusCode: 403, statusMessage: 'Sede non appartenente a questa organizzazione' })
  }

  const legacyId = sede.legacy_concessionario_id as string | null
  if (legacyId && legacyId !== concId) {
    throw createError({ statusCode: 403, statusMessage: 'Sede principale non associata a questo concessionario' })
  }

  const hasOffre = typeof body.offre_vendita === 'boolean' || typeof body.offre_assistenza === 'boolean'
  const offreV = hasOffre
    ? body.offre_vendita !== false
    : (sede.offre_vendita !== false)
  const offreA = hasOffre
    ? body.offre_assistenza !== false
    : (sede.offre_assistenza !== false)
  if (hasOffre && !offreV && !offreA) {
    throw createError({ statusCode: 400, statusMessage: 'Indica almeno vendita e/o assistenza per la sede' })
  }

  if (legacyId) {
    const updates: Record<string, unknown> = {}
    const concFields = [
      'nome', 'citta', 'provincia', 'via', 'cap', 'numero_civico', 'regione',
      'telefono', 'prefisso_telefono', 'tipo_concessionario', 'status'
    ] as const
    for (const key of concFields) {
      if (body[key] === undefined) continue
      if (key === 'status') {
        updates[key] = body[key] === 'active' ? 'active' : 'pending'
      } else if (key === 'tipo_concessionario') {
        const t = body[key]
        updates[key] = t === 'ufficiale' || t === 'multimarca' || t === 'selezionato' ? t : null
      } else {
        updates[key] = body[key] == null ? null : trim(body[key])
      }
    }
    if (body.marche_config !== undefined) {
      const cfg = parseMarcheConfigInput(body.marche_config)
      updates.marche_config = cfg
      Object.assign(updates, deriveMarcheListeFromConfig(cfg))
    }
    if (Object.keys(updates).length > 0) {
      const { error: ue } = await supabase.from('concessionari').update(updates).eq('id', legacyId)
      if (ue) throw createError({ statusCode: 500, statusMessage: ue.message })
    }
    if (hasOffre) {
      await patchLegacySedeOperativita(supabase, legacyId, {
        offre_vendita: typeof body.offre_vendita === 'boolean' ? body.offre_vendita : undefined,
        offre_assistenza: typeof body.offre_assistenza === 'boolean' ? body.offre_assistenza : undefined
      })
    }
    const { data: concRow, error: ce } = await supabase.from('concessionari').select('*').eq('id', legacyId).single()
    if (ce || !concRow) throw createError({ statusCode: 500, statusMessage: ce?.message || 'Lettura concessionario fallita' })
    await syncConcessionarioToOrgSede(supabase, concRow as any)
    const { data: out } = await supabase.from('concessionario_sedi').select('*').eq('id', sedeId).single()
    return out
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.nome !== undefined) patch.nome = trim(body.nome)
  if (body.via !== undefined) patch.via = trim(body.via)
  if (body.cap !== undefined) patch.cap = trim(body.cap)
  if (body.citta !== undefined) patch.citta = trim(body.citta)
  if (body.provincia !== undefined) patch.provincia = trim(body.provincia)
  if (body.regione !== undefined) patch.regione = trim(body.regione)
  if (body.numero_civico !== undefined) patch.numero_civico = trim(body.numero_civico)
  if (body.telefono !== undefined) patch.telefono = trim(body.telefono)
  if (body.prefisso_telefono !== undefined) patch.prefisso_telefono = trim(body.prefisso_telefono)
  if (typeof body.offre_vendita === 'boolean') patch.offre_vendita = body.offre_vendita
  if (typeof body.offre_assistenza === 'boolean') patch.offre_assistenza = body.offre_assistenza
  if (body.marche_config !== undefined) {
    const cfg = parseMarcheConfigInput(body.marche_config)
    patch.marche_config = cfg
    const d = deriveMarcheListeFromConfig(cfg)
    patch.marche_ufficiali = d.marche_ufficiali
    patch.marche_selezionate = d.marche_selezionate
  }

  const { data: updated, error: ue } = await supabase.from('concessionario_sedi').update(patch).eq('id', sedeId).select('*').single()
  if (ue) throw createError({ statusCode: 500, statusMessage: ue.message })
  return updated
})
