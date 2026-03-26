/**
 * Allinea `concessionari.tipo_concessionario` alle qualifiche vendita in `marche_config`.
 * Usabile lato client (label) e importato dai route handler server.
 */

import { QUALIFICHE_VENDITA_SET, type QualificaMarca } from '~/utils/marcaQualifiche'

export type TipoConcessionarioDb = 'ufficiale' | 'selezionato' | 'multimarca'

type RowLike = {
  vendita?: boolean
  qualifica?: QualificaMarca
  qualifica_vendita?: QualificaMarca
}

function qualificaVenditaEffettiva (r: RowLike): QualificaMarca | null {
  if (r.qualifica_vendita && QUALIFICHE_VENDITA_SET.has(r.qualifica_vendita)) {
    return r.qualifica_vendita
  }
  const q = r.qualifica
  if (q != null && QUALIFICHE_VENDITA_SET.has(q)) return q
  return null
}

export function deriveTipoConcessionarioFromConfig (rows: RowLike[]): TipoConcessionarioDb | null {
  const set = new Set<QualificaMarca>()
  for (const r of rows) {
    if (r.vendita !== true) continue
    const qv = qualificaVenditaEffettiva(r)
    if (qv) set.add(qv)
  }
  if (set.size === 0) return null
  if (set.size === 1) {
    const only = [...set][0]
    if (only === 'ufficiale') return 'ufficiale'
    if (only === 'rivenditore_selezionato') return 'selezionato'
    return 'multimarca'
  }
  return 'multimarca'
}

/** Etichetta UI admin per il tipo salvato in DB. */
export function labelTipoConcessionarioDerivato (tipo: string | null | undefined): string {
  const t = (tipo || '').trim().toLowerCase()
  if (t === 'ufficiale') return 'Ufficiali'
  if (t === 'selezionato') return 'Selezionati'
  if (t === 'multimarca') return 'Multimarca'
  return '— (definisci almeno una marca con vendita e qualifica)'
}
