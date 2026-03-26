/** Slug URL-safe per servizi_catalogo (unico in DB). */
export function slugifyServizioCatalogo (value: string): string {
  const s = String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return s || 'servizio'
}
