import type { SupabaseClient } from '@supabase/supabase-js'

/** Fallback URL slug se la tabella `categorie_moto` non è ancora migrata o manca il nome */
export const LEGACY_CATEGORY_SLUG: Record<string, string> = {
  Naked: 'naked',
  'Scooter Ruote alte': 'scooter',
  'Scooter Ruote basse': 'scooter',
  Turismo: 'turismo',
  Sportive: 'sportive',
  'Enduro Stradale': 'enduro',
  Adventure: 'adventure',
  Cruiser: 'cruiser',
  Touring: 'touring',
  Altro: 'moto',
  Moto: 'moto',
  Scooter: 'scooter'
}

/** Legacy: candidati `moto.categoria` per uno slug URL (prima query DB). */
const LEGACY_SLUG_TO_NOMI: Record<string, string[]> = {
  moto: ['Altro', 'Moto'],
  naked: ['Naked'],
  scooter: ['Scooter Ruote alte', 'Scooter Ruote basse', 'Scooter'],
  turismo: ['Turismo'],
  sportive: ['Sportive'],
  enduro: ['Enduro Stradale'],
  cross: ['Cross'],
  adventure: ['Adventure'],
  cruiser: ['Cruiser'],
  touring: ['Touring']
}

function normalizeCategoriaSlug (categoria: string): string {
  if (!categoria) return 'moto'
  return categoria.toLowerCase().replace(/\s+/g, '-')
}

/**
 * Mappa nome categoria (valore in `moto.categoria`) → slug URL.
 */
export async function fetchCategoriaNomeToSlugMap (
  service: SupabaseClient
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  const { data, error } = await service
    .from('categorie_moto')
    .select('nome, slug')
    .eq('attivo', true)
  if (error) {
    if (error.code === '42P01') return map
    console.warn('[categorieMotoHelpers] fetch map:', error.message)
    return map
  }
  for (const r of data || []) {
    const n = (r.nome || '').toString().trim()
    const s = (r.slug || '').toString().trim()
    if (n && s) map.set(n, s)
  }
  return map
}

export function categoryToSlugWithMap (
  categoria: string | null | undefined,
  nomeToSlug: Map<string, string>
): string {
  const c = (categoria || '').toString().trim()
  if (!c) return 'moto'
  const fromDb = nomeToSlug.get(c)
  if (fromDb) return fromDb
  const leg = LEGACY_CATEGORY_SLUG[c]
  if (leg) return leg
  return c
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/(^-|-$)/g, '') || 'moto'
}

/**
 * Valori possibili di `moto.categoria` per risolvere una URL `/[categoriaSlug]/[slug]`.
 */
export async function fetchCategoriaCandidatesForSlug (
  service: SupabaseClient,
  categoriaSlug: string
): Promise<string[]> {
  const slug = normalizeCategoriaSlug(categoriaSlug)
  const legacy = [...(LEGACY_SLUG_TO_NOMI[slug] || [])]
  const { data, error } = await service
    .from('categorie_moto')
    .select('nome')
    .eq('attivo', true)
    .eq('slug', slug)
  if (error && error.code !== '42P01') {
    console.warn('[categorieMotoHelpers] fetch candidates:', error.message)
  }
  const fromDb = (data || [])
    .map((r: { nome?: string }) => (r.nome || '').toString().trim())
    .filter(Boolean)
  const merged = [...legacy, ...fromDb, slug, slug.replace(/-/g, ' ')]
  return Array.from(new Set(merged.filter(Boolean)))
}
