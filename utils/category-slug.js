// Funzione per convertire categoria in slug URL
export function categoryToSlug(categoria) {
  if (!categoria) return 'moto'
  
  const categoryMap = {
    'Naked': 'naked',
    'Scooter Ruote alte': 'scooter',
    'Scooter Ruote basse': 'scooter',
    'Turismo': 'turismo',
    'Sportive': 'sportive',
    'Enduro Stradale': 'enduro',
    'Adventure': 'adventure',
    'Cruiser': 'cruiser',
    'Touring': 'touring'
  }
  
  return categoryMap[categoria] || 'moto'
}

// Funzione per creare slug da marca e modello
export function createSlug(marca, modello) {
  if (!marca || !modello) return ''

  const slugify = (value) =>
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')

  const marcaSlug = slugify(marca)
  const modelloSlug = slugify(modello)

  return [marcaSlug, modelloSlug].filter(Boolean).join('-')
}

// Normalizza uno slug esistente (robusto per caratteri speciali)
export function normalizeSlug(slug) {
  if (!slug) return ''
  return String(slug)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

// Funzione per creare URL completo
export function createMotoUrl(moto) {
  const categoria = categoryToSlug(moto.categoria)
  const slug = createSlug(moto.marca, moto.modello)
  
  return `/${categoria}/${slug}`
}
