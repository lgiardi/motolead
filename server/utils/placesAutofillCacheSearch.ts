export function sanitizePlacesSearchQuery (q: string): string {
  return q.trim().replace(/[%_*,()]/g, ' ').replace(/\s+/g, ' ').slice(0, 80)
}

export async function searchGooglePlacesCacheRows (
  supabase: { from: (t: string) => any },
  q: string,
  cittaExtra?: string
) {
  const safe = sanitizePlacesSearchQuery(q)
  if (safe.length < 2) {
    return { rows: [] as any[], error: null as Error | null }
  }
  const pattern = `%${safe}%`
  const cittaFiltro = cittaExtra ? sanitizePlacesSearchQuery(cittaExtra) : ''

  let query = supabase
    .from('google_places_cache')
    .select('id, nome_concessionario, indirizzo_completo, citta, provincia, cap, google_place_id, concessionario_id, stato')
    .or(`nome_concessionario.ilike.${pattern},citta.ilike.${pattern}`)
    .limit(25)

  if (cittaFiltro.length >= 2) {
    query = query.ilike('citta', `%${cittaFiltro}%`)
  }

  const { data, error } = await query
  return { rows: data || [], error }
}

export function formatCacheRowsForAutofillUi (rows: any[]) {
  return rows.map((r: any) => ({
    cache_id: r.id,
    label: r.nome_concessionario || 'Senza nome',
    subtitle: [r.indirizzo_completo, r.citta, r.provincia].filter(Boolean).join(' · ') || '—',
    google_place_id: r.google_place_id || null,
    concessionario_id_linked: r.concessionario_id || null,
    stato: r.stato || null
  }))
}
