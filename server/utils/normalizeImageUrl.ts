/** Ritorna l'URL così com'è da Supabase - il CDN usa i path esatti (_-_, .jpeg) */
export const normalizeImageUrl = (value?: string | null): string | null => {
  if (!value) return null
  const raw = String(value).trim()
  return raw || null
}

export const normalizeImageUrls = (values?: any): string[] => {
  if (!values) return []
  if (!Array.isArray(values)) return []
  return values
    .map((value) => normalizeImageUrl(value))
    .filter((value): value is string => Boolean(value))
}
