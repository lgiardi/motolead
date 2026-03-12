const COMPARE_STORAGE_KEY = 'prontomoto_compare_ids'
const MAX_COMPARE = 4

export function useCompareMotos() {
  // Stato globale condiviso tra tutte le pagine (IndexPage, dettaglio moto, concessionario, ecc.)
  const compareIds = useState<string[]>('compareIds', () => {
    if (typeof window === 'undefined') return []
    try {
      const stored = sessionStorage.getItem(COMPARE_STORAGE_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })

  function loadFromStorage() {
    if (typeof window === 'undefined') return
    try {
      const stored = sessionStorage.getItem(COMPARE_STORAGE_KEY)
      compareIds.value = stored ? JSON.parse(stored) : []
    } catch {
      compareIds.value = []
    }
  }

  function saveToStorage() {
    if (typeof window === 'undefined') return
    sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds.value))
  }

  function addToCompare(motoId: string): boolean {
    const id = String(motoId).trim()
    if (!id) return false
    loadFromStorage()
    if (compareIds.value.includes(id)) return false
    if (compareIds.value.length >= MAX_COMPARE) return false
    compareIds.value = [...compareIds.value, id]
    saveToStorage()
    return true
  }

  function toggleCompare(motoId: string): boolean {
    const id = String(motoId).trim()
    if (!id) return false
    loadFromStorage()
    if (compareIds.value.includes(id)) {
      removeFromCompare(id)
      return false
    }
    if (compareIds.value.length >= MAX_COMPARE) return false
    compareIds.value = [...compareIds.value, id]
    saveToStorage()
    return true
  }

  function isInCompare(motoId: string): boolean {
    return compareIds.value.includes(String(motoId).trim())
  }

  function canAddMore(): boolean {
    return compareIds.value.length < MAX_COMPARE
  }

  function removeFromCompare(motoId: string) {
    const id = String(motoId).trim()
    compareIds.value = compareIds.value.filter((x) => x !== id)
    saveToStorage()
  }

  function clearCompare() {
    compareIds.value = []
    saveToStorage()
  }

  function getCompareIds(): string[] {
    return [...compareIds.value]
  }

  return {
    compareIds: readonly(compareIds),
    addToCompare,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    getCompareIds,
    isInCompare,
    canAddMore,
    loadFromStorage,
    maxCompare: MAX_COMPARE
  }
}
