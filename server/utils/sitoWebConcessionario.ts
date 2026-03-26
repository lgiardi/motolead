/**
 * URL sito dealer da tabella `concessionari` (Honda + fonti per marca in `fonti_marca_sito`).
 * Allineato a by-slug e alla UI DealerCard.
 */
export function sitoWebFallbackDaConcessionario (conc: Record<string, unknown>): string | null {
  const honda = conc?.url_scheda_honda_it
  if (honda != null && String(honda).trim()) return String(honda).trim()
  const raw = conc?.fonti_marca_sito
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const v of Object.values(raw as Record<string, unknown>)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const u = (v as Record<string, unknown>).url_scheda
        if (u != null && String(u).trim()) return String(u).trim()
      }
    }
  }
  return null
}
