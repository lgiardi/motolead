/**
 * Normalizza `moto.colori` (jsonb): array di `{ nome, hex? }` o stringhe legacy.
 * `undefined` = campo assente nel body (nessun update).
 */
export function parseColoriCatalogo (v: unknown): Record<string, string>[] | undefined {
  if (v === undefined) return undefined
  if (v === null) return []
  let arr: unknown = v
  if (typeof v === 'string') {
    try {
      arr = JSON.parse(v)
    } catch {
      return []
    }
  }
  if (!Array.isArray(arr)) return []
  const out: Record<string, string>[] = []
  for (const item of arr) {
    if (typeof item === 'string') {
      const n = item.trim()
      if (n) out.push({ nome: n })
    } else if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>
      const nome = String(o.nome || o.name || '').trim()
      if (!nome) continue
      const hexRaw = o.hex
      if (hexRaw == null || hexRaw === '') {
        out.push({ nome })
      } else {
        const hex = String(hexRaw).trim().slice(0, 32)
        out.push({ nome, hex })
      }
    }
  }
  return out
}
