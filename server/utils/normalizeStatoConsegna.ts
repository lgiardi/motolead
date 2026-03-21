/** Valori ammessi in moto_concessionari.stato_consegna (check DB / dealer forms). */
export function normalizeStatoConsegna (raw: unknown): 'in_pronta_consegna' | 'in_arrivo' | 'ordinabili' {
  const v = raw == null ? '' : String(raw).trim()
  if (v === 'in_pronta_consegna') return 'in_pronta_consegna'
  if (v === 'in_arrivo') return 'in_arrivo'
  if (v === 'ordinabili') return 'ordinabili'
  return 'ordinabili'
}
