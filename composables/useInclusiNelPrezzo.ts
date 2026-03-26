/** Composable per le voci "inclusi nel prezzo" dal DB */

export interface InclusoNelPrezzo {
  id: string
  chiave: string
  label: string
  ordine?: number
}

let cachedList: InclusoNelPrezzo[] | null = null

export function useInclusiNelPrezzo() {
  async function getInclusiNelPrezzo(): Promise<InclusoNelPrezzo[]> {
    if (cachedList) return cachedList
    try {
      const data = await $fetch<InclusoNelPrezzo[]>('/api/inclusi-nel-prezzo')
      cachedList = Array.isArray(data) ? data : []
      return cachedList
    } catch {
      return []
    }
  }

  function parsePromozioniToLabels(promozioni: unknown, inclusiList: InclusoNelPrezzo[]): string[] {
    if (!promozioni || !Array.isArray(inclusiList) || inclusiList.length === 0) return []
    const p = typeof promozioni === 'string' ? (() => { try { return JSON.parse(promozioni) } catch { return null } })() : promozioni
    if (!p || typeof p !== 'object') return []
    const labels: string[] = []
    for (const inc of inclusiList) {
      const val = p[inc.chiave]
      if (val === true || val === 'true') {
        labels.push(inc.label)
      }
    }
    return labels
  }

  function invalidateCache() {
    cachedList = null
  }

  return { getInclusiNelPrezzo, parsePromozioniToLabels, invalidateCache }
}
