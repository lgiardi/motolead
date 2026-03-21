/**
 * Rivenditori attivi che dichiarano la marca in marche_ufficiali (e marche_selezionate se la colonna esiste in DB),
 * anche senza riga moto_concessionari (card “su ordinazione”). Non selezioniamo marche_selezionate in query se non migrato.
 * Match case-insensitive: .contains() di PostgREST falliva con "HONDA" vs "Honda".
 */

const MAX_CONCESSIONARI_SCAN = 8000

function normalizeMarcaKey (s: unknown): string {
  return String(s == null ? '' : s)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Normalizza `marche_ufficiali` da DB (array, JSON string, oggetto). */
export function jsonbMarcheList (raw: unknown): string[] {
  if (raw == null) return []
  if (Array.isArray(raw)) {
    return raw.map((x) => (typeof x === 'string' ? x : String(x)).trim()).filter(Boolean)
  }
  if (typeof raw === 'object' && raw !== null) {
    const vals = Object.values(raw as Record<string, unknown>)
    if (vals.length && vals.every((v) => typeof v === 'string' || typeof v === 'number')) {
      return vals.map((x) => String(x).trim()).filter(Boolean)
    }
  }
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw)
      return Array.isArray(j)
        ? j.map((x: unknown) => (typeof x === 'string' ? x : String(x)).trim()).filter(Boolean)
        : []
    } catch {
      return []
    }
  }
  return []
}

export function rowTrattaMarca (
  row: { marche_ufficiali?: unknown; marche_selezionate?: unknown },
  marca: string
): boolean {
  const t = normalizeMarcaKey(marca)
  if (!t) return false
  for (const x of jsonbMarcheList(row.marche_ufficiali)) {
    if (normalizeMarcaKey(x) === t) return true
  }
  for (const x of jsonbMarcheList(row.marche_selezionate)) {
    if (normalizeMarcaKey(x) === t) return true
  }
  return false
}

/** Una sola query: tutti i concessionari attivi con colonne marche (per filtro in memoria). */
export async function fetchAllActiveConcessionariForMarcheScan (
  client: { from: (t: string) => any },
  selectCols: string
): Promise<any[]> {
  const cols = selectCols.includes('marche_ufficiali')
    ? selectCols
    : `${selectCols}, marche_ufficiali`
  const { data, error } = await client
    .from('concessionari')
    .select(cols)
    .eq('status', 'active')
    .limit(MAX_CONCESSIONARI_SCAN)
  if (error) {
    console.error('[concessionariPerMarcaAttivi] scan:', error.message || error)
    return []
  }
  return data || []
}

/** Raggruppa per marca della pagina moto (dedup per id). */
export function groupConcessionariByMarche (
  rows: any[],
  marche: string[],
  geoAllowedConcIds: Set<string> | null
): Map<string, any[]> {
  const map = new Map<string, any[]>()
  for (const ma of marche) {
    map.set(ma, [])
  }
  for (const row of rows) {
    if (geoAllowedConcIds && !geoAllowedConcIds.has(String(row.id))) continue
    for (const ma of marche) {
      if (!rowTrattaMarca(row, ma)) continue
      const list = map.get(ma)!
      if (!list.some((r) => String(r.id) === String(row.id))) list.push(row)
    }
  }
  return map
}

export const CONCESSIONARI_COLS_LISTA_MOTO =
  'id, nome, citta, provincia, regione, telefono, email, ragione_sociale, cap, tipo_concessionario'

export const CONCESSIONARI_COLS_SCHEDA_MOTO =
  'id, nome, citta, provincia, telefono, email, via, status, ragione_sociale, cap, tipo_concessionario, marche_ufficiali'

/** Riga per /api/motos (card lista). */
export function buildVenditoreSoloOrdinazioneCard (conc: any) {
  const cittaPerLista =
    (conc.citta && String(conc.citta).trim()) ||
    (conc.provincia && String(conc.provincia).trim()) ||
    (conc.regione && String(conc.regione).trim()) ||
    'Italia'
  return {
    _id: conc.id,
    id: conc.id,
    nome: conc.nome,
    citta: cittaPerLista,
    tipo_concessionario: conc.tipo_concessionario || null,
    comune: null,
    provincia: conc.provincia || null,
    regione: conc.regione || null,
    telefono: conc.telefono || null,
    email: conc.email || null,
    ragione_sociale: conc.ragione_sociale || null,
    cap: conc.cap || null,
    stato_consegna: 'ordinabili',
    test_ride: false,
    offerta_attiva: false,
    km_zero: false,
    prezzo_speciale: null,
    quantita: null,
    promozioni: null,
    colori: [] as string[],
    colore: null,
    offerte_finanziamento: null,
    tag_bonus: [] as string[]
  }
}

/** Voce intermedia per by-slug (stesso shape dei join moto_concessionari). */
export function buildSchedaRigaOrdinazioneSenzaMotoConcessionari (conc: any) {
  return {
    concessionari: conc,
    prezzo_speciale: null,
    disponibile: false,
    quantita: null,
    colore: null,
    colori: null,
    km_zero: false,
    offerte_finanziamento: null,
    tag_bonus: [],
    promozioni: null,
    foto_principale: null,
    note: null,
    stato_consegna: 'ordinabili',
    test_ride: false,
    rating_medio: 0,
    numero_recensioni: 0
  }
}

/** Scheda singola: filtra dalla scan (stessa logica lista). */
export async function fetchConcessionariAttiviCheTrattanoMarca (
  client: { from: (t: string) => any },
  marca: string,
  selectCols: string
): Promise<any[]> {
  const rows = await fetchAllActiveConcessionariForMarcheScan(client, selectCols)
  return rows.filter((r) => rowTrattaMarca(r, marca))
}
