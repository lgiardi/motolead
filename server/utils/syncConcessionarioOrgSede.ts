import type { SupabaseClient } from '@supabase/supabase-js'

/** Riga `concessionari` dopo insert/update (campi usati per org + sede). */
export type ConcessionarioSyncInput = {
  id: string
  user_id: string | null
  nome?: string | null
  email?: string | null
  ragione_sociale?: string | null
  citta?: string | null
  provincia?: string | null
  via?: string | null
  cap?: string | number | null
  regione?: string | null
  numero_civico?: string | null
  telefono?: string | null
  prefisso_telefono?: string | null
  tipo_concessionario?: string | null
  status?: string | null
  marche_ufficiali?: unknown
  marche_selezionate?: unknown
  marche_config?: unknown
  ruoli_per_marca?: unknown
  fonti_marca_sito?: unknown
  partita_iva?: string | null
  codice_rea?: string | null
  codice_sdi?: string | null
}

function isMissingTableError(msg: string) {
  return /does not exist|schema cache/i.test(msg)
}

function asJsonbObject(v: unknown, fallback: Record<string, unknown>) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
  return fallback
}

function asJsonbArray(v: unknown, fallback: unknown[]) {
  return Array.isArray(v) ? v : fallback
}

/** Accetta string | number (es. CAP numerico da PostgREST) senza chiamare .trim su non-stringhe. */
function trimStr(v: unknown): string | null {
  if (v == null || v === '') return null
  const s = String(v).trim()
  return s === '' ? null : s
}

/**
 * Mantiene allineate `concessionario_organizzazioni` e `concessionario_sedi` con la riga `concessionari`.
 * Silenzioso se le tabelle non esistono ancora (migration non eseguita).
 */
export async function syncConcessionarioToOrgSede(supabase: SupabaseClient, conc: ConcessionarioSyncInput): Promise<void> {
  const userId = conc.user_id
  if (!userId) return

  const nome = trimStr(conc.nome) || 'Concessionario'
  const email = trimStr(conc.email) || 'noreply@placeholder.local'
  const fiscal = {
    partita_iva: trimStr(conc.partita_iva),
    codice_rea: trimStr(conc.codice_rea),
    codice_sdi: trimStr(conc.codice_sdi),
  }

  const { data: existingOrg, error: orgSelErr } = await supabase
    .from('concessionario_organizzazioni')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()

  if (orgSelErr) {
    if (isMissingTableError(orgSelErr.message || '')) return
    console.error('[syncConcessionarioToOrgSede] org select:', orgSelErr.message)
    return
  }

  let orgId = existingOrg?.id as string | undefined

  if (!orgId) {
    const { data: ins, error: orgInsErr } = await supabase
      .from('concessionario_organizzazioni')
      .insert({
        user_id: userId,
        nome,
        email,
        ragione_sociale: trimStr(conc.ragione_sociale),
        ...fiscal,
      })
      .select('id')
      .single()

    if (orgInsErr) {
      if (isMissingTableError(orgInsErr.message || '')) return
      console.error('[syncConcessionarioToOrgSede] org insert:', orgInsErr.message)
      return
    }
    orgId = ins.id
  } else {
    const { error: orgUpdErr } = await supabase
      .from('concessionario_organizzazioni')
      .update({
        nome,
        email,
        ragione_sociale: trimStr(conc.ragione_sociale),
        ...fiscal,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orgId)

    if (orgUpdErr && !isMissingTableError(orgUpdErr.message || '')) {
      console.error('[syncConcessionarioToOrgSede] org update:', orgUpdErr.message)
    }
  }

  const sedePayload = {
    organizzazione_id: orgId,
    nome: trimStr(conc.nome),
    legacy_concessionario_id: conc.id,
    via: trimStr(conc.via),
    cap: trimStr(conc.cap),
    citta: trimStr(conc.citta),
    provincia: trimStr(conc.provincia),
    regione: trimStr(conc.regione),
    numero_civico: trimStr(conc.numero_civico),
    telefono: trimStr(conc.telefono),
    prefisso_telefono: trimStr(conc.prefisso_telefono),
    tipo_concessionario: conc.tipo_concessionario || null,
    status: conc.status === 'active' ? 'active' : 'pending',
    marche_ufficiali: asJsonbArray(conc.marche_ufficiali, []),
    marche_selezionate: asJsonbArray(conc.marche_selezionate, []),
    marche_config: asJsonbArray(conc.marche_config, []),
    ruoli_per_marca: asJsonbObject(conc.ruoli_per_marca, {}),
    fonti_marca_sito: asJsonbObject(conc.fonti_marca_sito, {}),
    updated_at: new Date().toISOString(),
  }

  const { data: exSede, error: sedeSelErr } = await supabase
    .from('concessionario_sedi')
    .select('id')
    .eq('legacy_concessionario_id', conc.id)
    .maybeSingle()

  if (sedeSelErr && !isMissingTableError(sedeSelErr.message || '')) {
    console.error('[syncConcessionarioToOrgSede] sede select:', sedeSelErr.message)
    return
  }

  if (exSede?.id) {
    const { error: sedeErr } = await supabase.from('concessionario_sedi').update(sedePayload).eq('id', exSede.id)
    if (sedeErr && !isMissingTableError(sedeErr.message || '')) {
      console.error('[syncConcessionarioToOrgSede] sede update:', sedeErr.message)
    }
  } else {
    const { error: sedeErr } = await supabase.from('concessionario_sedi').insert({
      ...sedePayload,
      created_at: new Date().toISOString(),
    })
    if (sedeErr && !isMissingTableError(sedeErr.message || '')) {
      console.error('[syncConcessionarioToOrgSede] sede insert:', sedeErr.message)
    }
  }

  const { error: linkErr } = await supabase.from('concessionari').update({ organizzazione_id: orgId }).eq('id', conc.id)
  if (linkErr && !isMissingTableError(linkErr.message || '')) {
    console.error('[syncConcessionarioToOrgSede] concessionari.organizzazione_id:', linkErr.message)
  }

  const marcheSync = {
    marche_ufficiali: asJsonbArray(conc.marche_ufficiali, []),
    marche_selezionate: asJsonbArray(conc.marche_selezionate, []),
    marche_config: asJsonbArray(conc.marche_config, []),
    ruoli_per_marca: asJsonbObject(conc.ruoli_per_marca, {}),
    fonti_marca_sito: asJsonbObject(conc.fonti_marca_sito, {}),
    updated_at: new Date().toISOString(),
  }
  const { error: allSediErr } = await supabase
    .from('concessionario_sedi')
    .update(marcheSync)
    .eq('organizzazione_id', orgId)
  if (allSediErr && !isMissingTableError(allSediErr.message || '')) {
    console.error('[syncConcessionarioToOrgSede] sedi marche sync:', allSediErr.message)
  }
}
