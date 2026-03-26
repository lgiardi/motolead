import { marcheConfigArrayFromUnknown } from '~/server/utils/parseMarcheConfig'

/**
 * Rivenditori attivi che dichiarano la marca in marche_ufficiali (e marche_selezionate se la colonna esiste in DB),
 * anche senza riga moto_concessionari (card “su ordinazione”). Non selezioniamo marche_selezionate in query se non migrato.
 * Match case-insensitive: .contains() di PostgREST falliva con "HONDA" vs "Honda".
 * Con `marche_config`, ogni riga con marca corrispondente conta come trattamento marca (incl. rivenditore / officine).
 */

const MAX_CONCESSIONARI_SCAN = 8000

/** Chiave normalizzata per confrontare marche (moto, dealer, tabella `marche`). */
export function normalizeMarcaKey (s: unknown): string {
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

/** Ruolo vendita da `ruoli_per_marca` (chiave marca case-insensitive). */
export function ruoloVenditaDaRuoliPerMarca (
  row: { ruoli_per_marca?: unknown },
  marca: string
): string | null {
  const t = normalizeMarcaKey(marca)
  if (!t) return null
  const raw = row.ruoli_per_marca
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  for (const [k, v] of Object.entries(obj)) {
    if (normalizeMarcaKey(k) !== t) continue
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const vendita = (v as Record<string, unknown>).vendita
      if (vendita != null && String(vendita).trim() !== '') {
        return String(vendita).toLowerCase().trim()
      }
    }
    return null
  }
  return null
}

/**
 * True se il concessionario vende la marca (non solo assistenza).
 * Con riga `marche_config` per quella marca: solo se `vendita === true`.
 * Se `marche_config` ha righe ma nessuna per la marca, fallback legacy (`rowTrattaMarca`).
 */
export type RowVendeMarcaOpts = {
  /** Se non vuoto, la marca della moto deve comparire nel catalogo `marche` (stesse chiavi normalizzate). */
  marcheCatalogKeys?: Set<string>
}

export function rowVendeMarca (
  conc: Record<string, unknown>,
  marca: string,
  opts?: RowVendeMarcaOpts
): boolean {
  const t = normalizeMarcaKey(marca)
  if (!t) return false
  if (opts?.marcheCatalogKeys && opts.marcheCatalogKeys.size > 0) {
    if (!opts.marcheCatalogKeys.has(t)) return false
  }
  const cfg = marcheConfigArrayFromUnknown(conc.marche_config)
  if (cfg.length > 0) {
    const rows = cfg.filter(r => normalizeMarcaKey(r.marca) === t)
    if (rows.length > 0) {
      return rows.some(r => r.vendita === true)
    }
  }
  return rowTrattaMarca(conc as Parameters<typeof rowTrattaMarca>[0], marca)
}

/** Da `concessionario_sedi`: chi ha almeno una sede; chi ha almeno una sede con vendita (offre_vendita !== false). */
export type SedeVenditaFlags = {
  haAlmenoUnaSede: Set<string>
  venditaAbilitata: Set<string>
}

export async function fetchSedeVenditaFlagsForConcessionari (
  client: { from: (t: string) => any },
  concessionarioIds: string[]
): Promise<SedeVenditaFlags> {
  const haAlmenoUnaSede = new Set<string>()
  const venditaAbilitata = new Set<string>()
  const ids = [...new Set(concessionarioIds.map((id) => String(id)).filter(Boolean))]
  if (ids.length === 0) {
    return { haAlmenoUnaSede, venditaAbilitata }
  }
  const chunk = 200
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk)
    const { data, error } = await client
      .from('concessionario_sedi')
      .select('legacy_concessionario_id, offre_vendita')
      .in('legacy_concessionario_id', slice)
    if (error) {
      console.warn('[fetchSedeVenditaFlagsForConcessionari]', error.message || error)
      continue
    }
    for (const row of data || []) {
      const lid = (row as { legacy_concessionario_id?: unknown }).legacy_concessionario_id
      if (lid == null) continue
      const id = String(lid)
      haAlmenoUnaSede.add(id)
      if ((row as { offre_vendita?: unknown }).offre_vendita !== false) {
        venditaAbilitata.add(id)
      }
    }
  }
  return { haAlmenoUnaSede, venditaAbilitata }
}

/**
 * Lista/scheda moto: include il concessionario solo se vende la marca e, se esiste almeno una sede legacy, ha vendita abilitata.
 */
export function concessionarioIdoneoVenditaMoto (
  concessionarioId: string,
  conc: Record<string, unknown>,
  marcaMoto: string,
  flags: SedeVenditaFlags,
  opts?: RowVendeMarcaOpts
): boolean {
  if (!rowVendeMarca(conc, marcaMoto, opts)) return false
  const id = String(concessionarioId)
  if (flags.haAlmenoUnaSede.has(id)) {
    return flags.venditaAbilitata.has(id)
  }
  return true
}

export function rowTrattaMarca (
  row: { marche_ufficiali?: unknown; marche_selezionate?: unknown; ruoli_per_marca?: unknown; marche_config?: unknown },
  marca: string
): boolean {
  const t = normalizeMarcaKey(marca)
  if (!t) return false
  for (const r of marcheConfigArrayFromUnknown(row.marche_config)) {
    if (normalizeMarcaKey(r.marca) === t) return true
  }
  const rv = ruoloVenditaDaRuoliPerMarca(row, marca)
  if (rv === 'ufficiale' || rv === 'selezionato') return true
  if (rv === 'senza_mandato') return false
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
  let cols = selectCols.includes('marche_ufficiali')
    ? selectCols
    : `${selectCols}, marche_ufficiali`
  if (!cols.includes('marche_selezionate')) {
    cols = `${cols}, marche_selezionate`
  }
  if (!cols.includes('ruoli_per_marca')) {
    cols = `${cols}, ruoli_per_marca`
  }
  if (!cols.includes('marche_config')) {
    cols = `${cols}, marche_config`
  }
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

/** Come `groupConcessionariByMarche` ma solo concessionari con vendita marca + sede vendita (se sedi presenti). */
export function groupConcessionariByMarcheVendita (
  rows: any[],
  marche: string[],
  geoAllowedConcIds: Set<string> | null,
  sedeFlags: SedeVenditaFlags,
  idoneoOpts?: RowVendeMarcaOpts
): Map<string, any[]> {
  const map = new Map<string, any[]>()
  for (const ma of marche) {
    map.set(ma, [])
  }
  for (const row of rows) {
    if (geoAllowedConcIds && !geoAllowedConcIds.has(String(row.id))) continue
    const id = String(row.id)
    const rec = row as Record<string, unknown>
    for (const ma of marche) {
      if (!concessionarioIdoneoVenditaMoto(id, rec, ma, sedeFlags, idoneoOpts)) continue
      const list = map.get(ma)!
      if (!list.some((r) => String(r.id) === id)) list.push(row)
    }
  }
  return map
}

export const CONCESSIONARI_COLS_LISTA_MOTO =
  'id, nome, citta, provincia, regione, telefono, email, ragione_sociale, cap, tipo_concessionario, fonti_marca_sito, url_scheda_honda_it'

export const CONCESSIONARI_COLS_SCHEDA_MOTO =
  'id, nome, citta, provincia, telefono, email, via, status, ragione_sociale, cap, tipo_concessionario, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca, fonti_marca_sito, url_scheda_honda_it'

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
    tag_bonus: [] as string[],
    fonti_marca_sito: conc.fonti_marca_sito && typeof conc.fonti_marca_sito === 'object'
      ? conc.fonti_marca_sito
      : {},
    url_scheda_honda_it: conc.url_scheda_honda_it ?? null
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
