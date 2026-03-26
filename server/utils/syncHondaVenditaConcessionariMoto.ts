import { getSupabaseServiceClient } from '~/server/utils/supabase'
import {
  jsonbMarcheList,
  rowVendeMarca,
  ruoloVenditaDaRuoliPerMarca
} from '~/server/utils/concessionariPerMarcaAttivi'
import { marcheConfigArrayFromUnknown } from '~/server/utils/parseMarcheConfig'
import { syncMotoConcessionarioByMarche } from '~/server/utils/syncMotoByMarche'

function getAdmin () {
  return getSupabaseServiceClient()
}

function marcheDaRuoliVendita (row: Record<string, unknown>): string[] {
  const raw = row.ruoli_per_marca
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return []
  const out: string[] = []
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim()
    if (!key) continue
    const rv = ruoloVenditaDaRuoliPerMarca({ ruoli_per_marca: raw }, key)
    if (rv === 'ufficiale' || rv === 'selezionato') out.push(key)
  }
  return out
}

function marcheAttualiPerSync (conc: Record<string, unknown>): string[] {
  const set = new Set<string>()
  for (const r of marcheConfigArrayFromUnknown(conc.marche_config)) {
    const m = String(r.marca || '').trim()
    if (m) set.add(m)
  }
  for (const x of jsonbMarcheList(conc.marche_ufficiali)) {
    const m = String(x).trim()
    if (m) set.add(m)
  }
  for (const x of jsonbMarcheList(conc.marche_selezionate)) {
    const m = String(x).trim()
    if (m) set.add(m)
  }
  for (const m of marcheDaRuoliVendita(conc)) {
    if (m) set.add(m)
  }
  return [...set]
}

const MARCA_HONDA = 'Honda'

export type SyncHondaVenditaResult = {
  success: boolean
  concessionariProcessati: number
  aggiunte: number
  rimosse: number
  errori: number
  messaggi: string[]
}

/**
 * Per ogni concessionario con sede `offre_vendita` che vende Honda,
 * esegue `syncMotoConcessionarioByMarche` con tutte le sue marche (così non si rompono altri brand).
 */
export async function syncHondaVenditaConcessionariMoto (): Promise<SyncHondaVenditaResult> {
  const messaggi: string[] = []
  let concessionariProcessati = 0
  let aggiunte = 0
  let rimosse = 0
  let errori = 0

  const { data: sedi, error: sediErr } = await getAdmin()
    .from('concessionario_sedi')
    .select('legacy_concessionario_id, offre_vendita')
    .not('legacy_concessionario_id', 'is', null)

  if (sediErr) {
    return {
      success: false,
      concessionariProcessati: 0,
      aggiunte: 0,
      rimosse: 0,
      errori: 1,
      messaggi: [sediErr.message]
    }
  }

  const venditaIds = new Set<string>()
  for (const s of sedi || []) {
    if (s.offre_vendita === false) continue
    venditaIds.add(String(s.legacy_concessionario_id))
  }

  if (venditaIds.size === 0) {
    return {
      success: true,
      concessionariProcessati: 0,
      aggiunte: 0,
      rimosse: 0,
      errori: 0,
      messaggi: ['Nessuna sede con vendita e legacy_concessionario_id']
    }
  }

  const ids = [...venditaIds]
  const chunk = 80
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk)
    const { data: concRows, error: cErr } = await getAdmin()
      .from('concessionari')
      .select('id, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca')
      .in('id', slice)

    if (cErr) {
      errori += 1
      messaggi.push(cErr.message)
      continue
    }

    for (const conc of concRows || []) {
      const row = conc as Record<string, unknown>
      if (!rowVendeMarca(row, MARCA_HONDA)) continue

      let marche = marcheAttualiPerSync(row)
      if (marche.length === 0 && rowVendeMarca(row, MARCA_HONDA)) {
        marche = [MARCA_HONDA]
      }
      if (marche.length === 0) continue

      const id = String(row.id)
      const r = await syncMotoConcessionarioByMarche(id, [], marche)
      concessionariProcessati += 1
      aggiunte += r.added
      rimosse += r.removed
      if (!r.success || r.error) {
        errori += 1
        if (r.error) messaggi.push(`${id}: ${r.error}`)
      }
    }
  }

  messaggi.unshift(
    `OK: ${concessionariProcessati} concessionari con vendita Honda, +${aggiunte} link, −${rimosse} link`
  )

  return {
    success: errori === 0,
    concessionariProcessati,
    aggiunte,
    rimosse,
    errori,
    messaggi
  }
}
