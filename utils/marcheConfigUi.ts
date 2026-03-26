/**
 * Normalizzazione righe marche_config per form admin (client).
 */

import {
  QUALIFICHE_ASSISTENZA_SET,
  QUALIFICHE_VENDITA_SET,
  TUTTE_QUALIFICHE_OK
} from '~/utils/marcaQualifiche'

export type MarcaRowUi = {
  marca: string
  qualifica_vendita: string
  qualifica_assistenza: string
  vendita: boolean
  assistenza: boolean
  qualifica: string
}

/** Da API / DB verso stato form. */
export function marcheRowFromApi (r: Record<string, unknown>): MarcaRowUi | null {
  const marca = String(r.marca || '').trim()
  if (!marca) return null
  let qv = String(r.qualifica_vendita || '').trim()
  let qa = String(r.qualifica_assistenza || '').trim()
  const ql = String(r.qualifica || '').trim()
  if (!qv && !qa && ql) {
    if (QUALIFICHE_ASSISTENZA_SET.has(ql)) qa = ql
    else if (QUALIFICHE_VENDITA_SET.has(ql)) qv = ql
  }
  if (!qv || !QUALIFICHE_VENDITA_SET.has(qv)) qv = 'ufficiale'
  if (!qa || !QUALIFICHE_ASSISTENZA_SET.has(qa)) qa = 'officina_autorizzata'
  return {
    marca,
    qualifica_vendita: qv,
    qualifica_assistenza: qa,
    vendita: r.vendita === true,
    assistenza: r.assistenza === true,
    qualifica: ql && TUTTE_QUALIFICHE_OK.has(ql) ? ql : qv
  }
}

export function marcheRigheFromConfigArray (raw: unknown): MarcaRowUi[] {
  if (!Array.isArray(raw) || raw.length === 0) return []
  const out: MarcaRowUi[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const row = marcheRowFromApi(item as Record<string, unknown>)
    if (row) out.push(row)
  }
  return out
}

/** Righe da marche_ufficiali / marche_selezionate se config vuoto. */
export function marcheRigheFromLegacyListe (uff: unknown, sel: unknown): MarcaRowUi[] {
  const rows: MarcaRowUi[] = []
  const base = (x: unknown) => ({
    marca: String(x).trim(),
    qualifica_vendita: 'ufficiale',
    qualifica_assistenza: 'officina_autorizzata',
    vendita: true,
    assistenza: false,
    qualifica: 'ufficiale'
  })
  if (Array.isArray(uff)) {
    for (const m of uff) {
      const marca = String(m).trim()
      if (marca) rows.push({ ...base(m), marca, qualifica_vendita: 'ufficiale', qualifica: 'ufficiale' })
    }
  }
  if (Array.isArray(sel)) {
    for (const m of sel) {
      const marca = String(m).trim()
      if (!marca) continue
      if (rows.some((x) => x.marca.toLowerCase() === marca.toLowerCase())) continue
      rows.push({
        marca,
        qualifica_vendita: 'rivenditore_selezionato',
        qualifica_assistenza: 'officina_autorizzata',
        vendita: true,
        assistenza: false,
        qualifica: 'rivenditore_selezionato'
      })
    }
  }
  return rows
}

export function validateMarcheRigheUi (
  rows: MarcaRowUi[],
  sedeOffreVendita: boolean,
  sedeOffreAssistenza: boolean
): string | null {
  for (const r of rows) {
    if (!r.marca?.trim()) continue
    const v = sedeOffreVendita && r.vendita === true
    const a = sedeOffreAssistenza && r.assistenza === true
    if (!v && !a) {
      return 'Per ogni marca con nome indicato, attiva almeno vendita o assistenza (in base a cosa offre la sede).'
    }
    if (v && !QUALIFICHE_VENDITA_SET.has(r.qualifica_vendita)) {
      return 'Completa la qualifica vendita (sezione Vendita) per ogni marca.'
    }
    if (a && !QUALIFICHE_ASSISTENZA_SET.has(r.qualifica_assistenza)) {
      return 'Completa la qualifica assistenza (sezione Assistenza) per ogni marca.'
    }
  }
  const incomplete = rows.some((r) => {
    const hasM = !!(r.marca && r.marca.trim())
    if (!hasM) return false
    const v = sedeOffreVendita && r.vendita === true
    const a = sedeOffreAssistenza && r.assistenza === true
    return !v && !a
  })
  if (incomplete) return 'Rimuovi righe marca vuote o compila vendita/assistenza.'
  return null
}

export function marcheConfigPayloadFromRighe (
  rows: MarcaRowUi[],
  sedeOffreVendita: boolean,
  sedeOffreAssistenza: boolean
): Record<string, unknown>[] {
  return rows
    .filter((r) => r.marca && r.marca.trim())
    .map((r) => {
      const marca = r.marca.trim()
      const vendita = sedeOffreVendita && r.vendita === true
      const assistenza = sedeOffreAssistenza && r.assistenza === true
      const qv = vendita ? r.qualifica_vendita : undefined
      const qa = assistenza ? r.qualifica_assistenza : undefined
      const qualifica = (qv || qa || r.qualifica || 'ufficiale') as string
      const o: Record<string, unknown> = {
        marca,
        qualifica,
        vendita,
        assistenza
      }
      if (qv && QUALIFICHE_VENDITA_SET.has(qv)) o.qualifica_vendita = qv
      if (qa && QUALIFICHE_ASSISTENZA_SET.has(qa)) o.qualifica_assistenza = qa
      return o
    })
}

export function defaultMarcaRowUi (
  sedeOffreVendita: boolean,
  sedeOffreAssistenza: boolean
): MarcaRowUi {
  const onlyV = sedeOffreVendita && !sedeOffreAssistenza
  const onlyA = !sedeOffreVendita && sedeOffreAssistenza
  return {
    marca: '',
    qualifica_vendita: 'ufficiale',
    qualifica_assistenza: 'officina_autorizzata',
    vendita: onlyA ? false : sedeOffreVendita,
    assistenza: onlyV ? false : sedeOffreAssistenza,
    qualifica: 'ufficiale'
  }
}
