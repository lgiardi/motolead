/**
 * Etichette scheda/preventivo per tipo concessionario + marca moto (dinamica).
 */
export function dealerTipoBadgeLabel (
  tipo: string | undefined | null,
  marcaMoto: string | undefined | null
): string {
  const t = (tipo || '').toLowerCase().trim()
  const m = String(marcaMoto || '').trim()
  if (t === 'ufficiale') {
    return m ? `Concessionario ufficiale ${m}` : 'Concessionario ufficiale'
  }
  if (t === 'selezionato') {
    return m ? `Rivenditore ${m} Selezionato` : 'Rivenditore Selezionato'
  }
  return 'Rivenditore Multimarca'
}
