// Funzione per normalizzare slug (rimuove accenti, etc.)
export function normalizeSlug(str: string): string {
  if (!str) return ''
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// Funzione per ottenere l'ID del concessionario da slug o ID
export async function getConcessionarioIdFromSlugOrId(
  supabase: any,
  slugOrId: string
): Promise<string | null> {
  if (!slugOrId) return null

  // Verifica se è un UUID (ID)
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId)

  if (isUUID) {
    // È già un ID, verifica che esista
    const { data } = await supabase
      .from('concessionari')
      .select('id')
      .eq('id', slugOrId)
      .eq('status', 'active')
      .single()
    
    return data?.id || null
  } else {
    // È uno slug, cerca il concessionario per nome normalizzato
    const { data: allConcessionari } = await supabase
      .from('concessionari')
      .select('id, nome')
      .eq('status', 'active')
    
    if (!allConcessionari) return null

    const concessionario = allConcessionari.find(c => {
      const concessionarioSlug = normalizeSlug(c.nome)
      return concessionarioSlug === slugOrId
    })

    return concessionario?.id || null
  }
}









