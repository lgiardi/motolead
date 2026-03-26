/**
 * Config marche per concessionario: righe con qualifica legacy + opzionali qualifica_vendita / qualifica_assistenza.
 * Deriva le liste legacy marche_ufficiali / marche_selezionate per API e scan esistenti.
 */

import {
  QUALIFICHE_ASSISTENZA_SET,
  QUALIFICHE_VENDITA_SET,
  type QualificaMarca,
  TUTTE_QUALIFICHE_OK
} from '~/utils/marcaQualifiche'

export type { QualificaMarca }
export { QUALIFICHE_MARCA } from '~/utils/marcaQualifiche'

export type MarcaConfigRow = {
  marca: string
  qualifica: QualificaMarca
  vendita?: boolean
  assistenza?: boolean
  qualifica_vendita?: QualificaMarca
  qualifica_assistenza?: QualificaMarca
}

function normMarca (s: unknown): string {
  return String(s == null ? '' : s).trim()
}

function normalizeIncomingRow (o: Record<string, unknown>): MarcaConfigRow | null {
  const marca = normMarca(o.marca)
  if (!marca) return null

  let vendita = o.vendita === true
  let assistenza = o.assistenza === true

  const qvIn = String(o.qualifica_vendita || '').trim().toLowerCase()
  const qaIn = String(o.qualifica_assistenza || '').trim().toLowerCase()
  const ql = String(o.qualifica || '').trim().toLowerCase()

  let qualifica_vendita: QualificaMarca | undefined
  let qualifica_assistenza: QualificaMarca | undefined

  if (TUTTE_QUALIFICHE_OK.has(qvIn) && QUALIFICHE_VENDITA_SET.has(qvIn)) {
    qualifica_vendita = qvIn as QualificaMarca
  }
  if (TUTTE_QUALIFICHE_OK.has(qaIn) && QUALIFICHE_ASSISTENZA_SET.has(qaIn)) {
    qualifica_assistenza = qaIn as QualificaMarca
  }

  if (!qualifica_vendita && !qualifica_assistenza && TUTTE_QUALIFICHE_OK.has(ql)) {
    if (QUALIFICHE_VENDITA_SET.has(ql)) qualifica_vendita = ql as QualificaMarca
    else qualifica_assistenza = ql as QualificaMarca
  }

  if (qualifica_vendita && !qualifica_assistenza) {
    vendita = true
    if (!assistenza) assistenza = false
  } else if (qualifica_assistenza && !qualifica_vendita) {
    assistenza = true
    if (!vendita) vendita = false
  } else if (qualifica_vendita && qualifica_assistenza) {
    vendita = true
    assistenza = true
  }

  const qualifica = (qualifica_vendita || qualifica_assistenza || ql) as QualificaMarca
  if (!TUTTE_QUALIFICHE_OK.has(qualifica)) return null

  const out: MarcaConfigRow = {
    marca,
    qualifica,
    vendita,
    assistenza
  }
  if (qualifica_vendita) out.qualifica_vendita = qualifica_vendita
  if (qualifica_assistenza) out.qualifica_assistenza = qualifica_assistenza
  return out
}

/** Body API: array o JSON string → righe valide (dedup ultima occorrenza per marca). */
export function parseMarcheConfigInput (raw: unknown): MarcaConfigRow[] {
  let arr: unknown[] = []
  if (raw == null) return []
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) return []
    try {
      const j = JSON.parse(t) as unknown
      arr = Array.isArray(j) ? j : []
    } catch {
      return []
    }
  } else if (Array.isArray(raw)) {
    arr = raw
  } else {
    return []
  }
  const byMarca = new Map<string, MarcaConfigRow>()
  for (const item of arr) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const row = normalizeIncomingRow(item as Record<string, unknown>)
    if (row) byMarca.set(row.marca.toLowerCase(), row)
  }
  return [...byMarca.values()]
}

/** Qualifica vendita effettiva per liste legacy. */
function qualificaVenditaEffettiva (r: MarcaConfigRow): QualificaMarca | null {
  if (r.qualifica_vendita && QUALIFICHE_VENDITA_SET.has(r.qualifica_vendita)) {
    return r.qualifica_vendita
  }
  if (QUALIFICHE_VENDITA_SET.has(r.qualifica)) return r.qualifica
  return null
}

/** Liste legacy per colonne DB e sync sede. */
export function deriveMarcheListeFromConfig (rows: MarcaConfigRow[]): { marche_ufficiali: string[]; marche_selezionate: string[] } {
  const uff: string[] = []
  const sel: string[] = []
  for (const r of rows) {
    const qv = qualificaVenditaEffettiva(r)
    if (qv === 'ufficiale') uff.push(r.marca)
    else if (qv === 'rivenditore_selezionato') sel.push(r.marca)
  }
  return { marche_ufficiali: uff, marche_selezionate: sel }
}

export function marcheConfigArrayFromUnknown (raw: unknown): MarcaConfigRow[] {
  return parseMarcheConfigInput(raw)
}

function asStringList (raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.map((x) => String(x).trim()).filter(Boolean)
}

/** Migrazione UI: da colonne legacy se `marche_config` assente o vuoto. */
export function marcheConfigFromLegacyLists (
  marche_ufficiali: unknown,
  marche_selezionate: unknown
): MarcaConfigRow[] {
  const byKey = new Map<string, MarcaConfigRow>()
  for (const marca of asStringList(marche_ufficiali)) {
    byKey.set(marca.toLowerCase(), {
      marca,
      qualifica: 'ufficiale',
      qualifica_vendita: 'ufficiale',
      vendita: true,
      assistenza: false
    })
  }
  for (const marca of asStringList(marche_selezionate)) {
    const k = marca.toLowerCase()
    if (!byKey.has(k)) {
      byKey.set(k, {
        marca,
        qualifica: 'rivenditore_selezionato',
        qualifica_vendita: 'rivenditore_selezionato',
        vendita: true,
        assistenza: false
      })
    }
  }
  return [...byKey.values()]
}

/**
 * Per vetrina: filtra cosa mostrare in base a cosa la sede offre (vendita / assistenza).
 * Non modifica i dati salvati; utile per badge o testi condizionali.
 */
export function rowMarcaVisibilePerSede (
  r: MarcaConfigRow,
  offreVendita: boolean,
  offreAssistenza: boolean
): { vendita: boolean; assistenza: boolean } {
  const haV = (r.vendita === true) && offreVendita && !!qualificaVenditaEffettiva(r)
  const qa =
    r.qualifica_assistenza && QUALIFICHE_ASSISTENZA_SET.has(r.qualifica_assistenza)
      ? r.qualifica_assistenza
      : QUALIFICHE_ASSISTENZA_SET.has(r.qualifica)
        ? r.qualifica
        : null
  const haA = (r.assistenza === true) && offreAssistenza && !!qa
  return { vendita: haV, assistenza: haA }
}
