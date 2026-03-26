/**
 * Normalizza `fonti_marca_sito`: per ogni marca, opzionalmente url_scheda + email_sito (dati sul sito ufficiale del marchio).
 */

const MAX_URL = 2048

function trimStr (raw: unknown): string | undefined {
  if (raw == null) return undefined
  const s = String(raw).trim()
  return s || undefined
}

/** Email molto permissiva (solo presenza @). */
function normEmail (raw: unknown): string | undefined {
  const s = trimStr(raw)
  if (!s || !s.includes('@')) return undefined
  return s.toLowerCase()
}

/** URL: stringa non vuota, lunghezza limitata. */
function normUrl (raw: unknown): string | undefined {
  const s = trimStr(raw)
  if (!s || s.length > MAX_URL) return undefined
  if (!/^https?:\/\//i.test(s) && !s.startsWith('/')) {
    // accetta anche path relativi rari; altrimenti scarta
    if (!s.includes('.')) return undefined
  }
  return s
}

export function parseFontiMarcaSitoInput (raw: unknown): Record<string, { url_scheda?: string; email_sito?: string }> {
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
  const out: Record<string, { url_scheda?: string; email_sito?: string }> = {}
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const marca = String(k).trim()
    if (!marca) continue
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue
    const vo = v as Record<string, unknown>
    const url_scheda = normUrl(vo.url_scheda)
    const email_sito = normEmail(vo.email_sito)
    if (!url_scheda && !email_sito) continue
    const entry: { url_scheda?: string; email_sito?: string } = {}
    if (url_scheda) entry.url_scheda = url_scheda
    if (email_sito) entry.email_sito = email_sito
    out[marca] = entry
  }
  return out
}
