/**
 * Normalizza `ruoli_per_marca` da body API → oggetto sicuro per Supabase JSONB.
 * Chiavi = nome marca; valori: { vendita?, assistenza? } con enum controllati.
 */

const VENDITA_OK = new Set(['ufficiale', 'selezionato', 'senza_mandato', 'non_dichiarato'])
const ASSISTENZA_OK = new Set(['autorizzata', 'non_autorizzata', 'non_dichiarato'])

function normToken (raw: unknown, allowed: Set<string>): string | undefined {
  if (raw == null || raw === '') return undefined
  const s = String(raw).toLowerCase().trim()
  return allowed.has(s) ? s : undefined
}

/** Da body: oggetto, stringa JSON, null → Record marca → { vendita?, assistenza? }. */
export function parseRuoliPerMarcaInput (raw: unknown): Record<string, { vendita?: string; assistenza?: string }> {
  if (raw == null) return {}
  let obj: unknown = raw
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) return {}
    try {
      obj = JSON.parse(t) as unknown
    } catch {
      return {}
    }
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return {}
  const out: Record<string, { vendita?: string; assistenza?: string }> = {}
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const marca = String(k).trim()
    if (!marca) continue
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue
    const vo = v as Record<string, unknown>
    const vendita = normToken(vo.vendita, VENDITA_OK)
    const assistenza = normToken(vo.assistenza, ASSISTENZA_OK)
    if (vendita === undefined && assistenza === undefined) continue
    const entry: { vendita?: string; assistenza?: string } = {}
    if (vendita !== undefined) entry.vendita = vendita
    if (assistenza !== undefined) entry.assistenza = assistenza
    out[marca] = entry
  }
  return out
}
