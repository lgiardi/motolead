import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
const supabase = createClient(supabaseUrl, supabaseKey)

// Cache in memoria per categoria: evita di riscaricare tutte le moto ogni volta
// key: categoriaSlug -> { index: Map<motoSlug, motoId>, builtAt }
const motoSlugIndexByCategoria = new Map<string, { index: Map<string, string>; builtAt: number }>()
const MOTO_SLUG_INDEX_TTL_MS = 10 * 60 * 1000

// Cache in memoria per dettaglio moto (risposta già pronta)
const motoDetailCache = new Map<string, { data: any; builtAt: number }>()
const MOTO_DETAIL_TTL_MS = 5 * 60 * 1000

// Funzione per convertire categoria in slug URL
function categoryToSlug(categoria: string): string {
  if (!categoria) return 'moto'
  
  const categoryMap: Record<string, string> = {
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
function createSlug(marca: string, modello: string): string {
  if (!marca || !modello) return ''
  
  const marcaSlug = marca.toLowerCase().replace(/\s+/g, '-')
  const modelloSlug = modello.toLowerCase().replace(/\s+/g, '-')
  
  return `${marcaSlug}-${modelloSlug}`
}

function normalizeCategoriaSlug(categoria: string): string {
  if (!categoria) return 'moto'
  return categoria.toLowerCase().replace(/\s+/g, '-')
}

async function getMotoIdByCategoriaESlug(categoriaSlug: string, motoSlug: string): Promise<string | null> {
  const now = Date.now()
  const categoriaNorm = normalizeCategoriaSlug(categoriaSlug)
  const cache = motoSlugIndexByCategoria.get(categoriaNorm)
  if (cache && now - cache.builtAt < MOTO_SLUG_INDEX_TTL_MS) {
    return cache.index.get(motoSlug) || null
  }

  // Ricostruisci indice SOLO per la categoria richiesta (molto più veloce)
  let motos: any[] | null = null
  let error: any = null

  // 1) tentativo diretto: categoria già in formato slug
  const res1 = await supabase
    .from('moto')
    .select('id, marca, modello, categoria')
    .eq('is_disponibile', true)
    .eq('categoria', categoriaNorm)
  motos = res1.data || null
  error = res1.error

  // 2) fallback: categoria in DB potrebbe avere spazi (es. "scooter ruote basse")
  if ((!motos || motos.length === 0) && !error) {
    const categoriaSpazi = categoriaNorm.replace(/-/g, ' ')
    const res2 = await supabase
      .from('moto')
      .select('id, marca, modello, categoria')
      .eq('is_disponibile', true)
      .ilike('categoria', categoriaSpazi)
    motos = res2.data || null
    error = res2.error
  }

  if (error) {
    console.error('Errore Supabase nel recupero indice moto (per categoria):', error)
    return null
  }

  const idx = new Map<string, string>()
  for (const m of motos || []) {
    const slug = createSlug(m.marca, m.modello)
    if (!slug || !m.id) continue
    if (!idx.has(slug)) idx.set(slug, m.id.toString())
  }

  motoSlugIndexByCategoria.set(categoriaNorm, { index: idx, builtAt: now })
  return idx.get(motoSlug) || null
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { categoria, slug, citta } = body
    
    if (!categoria || !slug) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Categoria e slug sono richiesti'
      })
    }
    
    // Lookup veloce: categoria+slug -> id (cache in memoria)
    // Nota: in DB la categoria può avere maiuscole/spazi: prova più varianti
    const categoriaNorm = normalizeCategoriaSlug(categoria)
    const motoId =
      (await getMotoIdByCategoriaESlug(categoriaNorm, slug)) ||
      (await getMotoIdByCategoriaESlug(categoria, slug))
    if (!motoId) {
      throw createError({ statusCode: 404, statusMessage: 'Moto non trovata' })
    }

    // Cache hit: restituisci subito (UX super veloce)
    const cached = motoDetailCache.get(motoId)
    if (cached && Date.now() - cached.builtAt < MOTO_DETAIL_TTL_MS) {
      return {
        ...cached.data,
        cittaSelezionata: citta || null
      }
    }

    // Recupera solo la moto trovata (1 riga)
    const { data: motoTrovata, error: motoError } = await supabase
      .from('moto')
      .select('*')
      .eq('id', motoId)
      .single()

    if (motoError || !motoTrovata) {
      console.error('Errore Supabase nel recupero moto singola:', motoError)
      throw createError({
        statusCode: 404,
        statusMessage: 'Moto non trovata',
        data: motoError?.message
      })
    }
    
    // Recupera collegamenti moto-concessionari (senza join pesante)
    const { data: linkRows, error: linkError } = await supabase
      .from('moto_concessionari')
      .select('concessionario_id, prezzo_speciale, disponibile, quantita, colore, promozioni, foto_principale, note, moto_id')
      .eq('moto_id', motoTrovata.id.toString())

    if (linkError) {
      console.error(`Errore Supabase per collegamenti moto_concessionari (${motoTrovata.id}):`, linkError)
    }

    const linkSafe = (linkRows || []).filter(Boolean)
    const concessionarioIds = Array.from(new Set(linkSafe.map(r => r.concessionario_id).filter(Boolean))) as string[]

    // Recupera concessionari (solo active)
    let concessionariById = new Map<string, any>()
    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, nome, citta, provincia, telefono, email, via, status')
        .in('id', concessionarioIds)
        .eq('status', 'active')

      if (concError) {
        console.error('Errore Supabase nel recupero concessionari:', concError)
      } else if (concessionari) {
        concessionariById = new Map(concessionari.map((c: any) => [c.id, c]))
      }
    }

    // Rating: 1 query totale (evita N+1)
    const ratingByConcessionarioId = new Map<string, { sum: number; count: number }>()
    if (concessionarioIds.length > 0) {
      const { data: recensioni, error: recError } = await supabase
        .from('recensioni_concessionari')
        .select('concessionario_id, voto')
        .in('concessionario_id', concessionarioIds)
        .eq('status', 'approved')

      if (recError) {
        console.error('Errore Supabase nel recupero recensioni (batch):', recError)
      } else if (recensioni) {
        for (const r of recensioni) {
          const id = (r as any).concessionario_id as string
          const voto = Number((r as any).voto) || 0
          const curr = ratingByConcessionarioId.get(id) || { sum: 0, count: 0 }
          curr.sum += voto
          curr.count += 1
          ratingByConcessionarioId.set(id, curr)
        }
      }
    }

    const concessionariConRating = linkSafe
      .map((row: any) => {
        const conc = concessionariById.get(row.concessionario_id)
        if (!conc) return null

        // Mantieni logica precedente: non filtriamo per città qui (lo fa il frontend)
        const stats = ratingByConcessionarioId.get(conc.id)
        const numeroRecensioni = stats?.count || 0
        const ratingMedio = numeroRecensioni > 0 ? (stats!.sum / numeroRecensioni) : 0

        return {
          concessionari: conc,
          prezzo_speciale: row.prezzo_speciale,
          disponibile: row.disponibile,
          quantita: row.quantita,
          colore: row.colore,
          promozioni: row.promozioni,
          foto_principale: row.foto_principale,
          note: row.note,
          rating_medio: Math.round(ratingMedio * 10) / 10,
          numero_recensioni: numeroRecensioni
        }
      })
      .filter(Boolean) as any[]

    // Estrai le città uniche dai concessionari attivi
    const cittaDisponibili = [...new Set(concessionariConRating.map(c => c.concessionari?.citta).filter(Boolean))]
    
    // Trasforma i dati per il frontend con mappatura completa dei campi tecnici
    const motoData = {
      id: motoTrovata.id,
      marca: motoTrovata.marca,
      modello: motoTrovata.modello,
      allestimento: motoTrovata.allestimento,
      categoria: motoTrovata.categoria,
      cilindrata: motoTrovata.cilindrata,
      prezzo: motoTrovata.prezzo,
      potenza: motoTrovata.potenza,
      // Mappatura camelCase per il frontend
      pesoASecco: motoTrovata.peso_a_secco,
      peso_a_secco: motoTrovata.peso_a_secco, // Mantieni anche snake_case per compatibilità
      peso_in_ordine_di_marcia: motoTrovata.peso_in_ordine_di_marcia,
      alimentazione: motoTrovata.alimentazione,
      trasmissione: motoTrovata.trasmissione,
      frizione: motoTrovata.frizione,
      rapporti: motoTrovata.rapporti || null,
      lunghezza: motoTrovata.lunghezza,
      larghezza: motoTrovata.larghezza,
      altezza: motoTrovata.altezza,
      altezza_minima_da_terra: motoTrovata.altezza_minima_da_terra,
      altezza_sella_da_terra_min: motoTrovata.altezza_sella_da_terra_min,
      altezza_sella_da_terra_max: motoTrovata.altezza_sella_da_terra_max,
      interasse: motoTrovata.interasse,
      // Mappatura camelCase per freni
      frenoAnteriore: motoTrovata.freno_anteriore,
      freno_anteriore: motoTrovata.freno_anteriore,
      frenoPosteriore: motoTrovata.freno_posteriore,
      freno_posteriore: motoTrovata.freno_posteriore,
      abs: motoTrovata.abs,
      // Mappatura camelCase per ruote
      ruotaAnteriore: motoTrovata.ruota_anteriore,
      ruota_anteriore: motoTrovata.ruota_anteriore,
      ruotaPosteriore: motoTrovata.ruota_posteriore,
      ruota_posteriore: motoTrovata.ruota_posteriore,
      tipoRuote: motoTrovata.tipo_ruote,
      tipo_ruote: motoTrovata.tipo_ruote,
      // Mappatura camelCase per serbatoio e consumo
      capacitaSerbatoio: motoTrovata.capacita_serbatoio_carburante,
      capacita_serbatoio_carburante: motoTrovata.capacita_serbatoio_carburante,
      capacita_riserva_carburante: motoTrovata.capacita_riserva_carburante,
      consumo: motoTrovata.consumo_medio_vmtc,
      consumo_medio_vmtc: motoTrovata.consumo_medio_vmtc,
      // Colore (se presente nel DB)
      colore: motoTrovata.colore || motoTrovata.colori?.[0] || null,
      colori: motoTrovata.colori || [],
      anno_inizio_produzione: motoTrovata.anno_inizio_produzione,
      anno_fine_produzione: motoTrovata.anno_fine_produzione,
      garanzia: motoTrovata.garanzia,
      optional: motoTrovata.optional,
      immagineCopertina: motoTrovata.immagine_copertina,
      // Assicurati che immaginiGallery sia sempre un array valido
      immaginiGallery: (() => {
        const gallery = motoTrovata.immagini_gallery
        if (!gallery) return []
        if (Array.isArray(gallery)) return gallery
        // Se è una stringa, prova a parsarla come JSON
        if (typeof gallery === 'string') {
          try {
            const parsed = JSON.parse(gallery)
            return Array.isArray(parsed) ? parsed : []
          } catch {
            return []
          }
        }
        return []
      })(),
      isDisponibile: motoTrovata.is_disponibile,
      isPromozione: motoTrovata.is_promozione,
      link: motoTrovata.link,
      alesaggio: motoTrovata.alesaggio,
      corsa: motoTrovata.corsa,
      cilindri: motoTrovata.cilindri,
      configurazione_cilindri: motoTrovata.configurazione_cilindri,
      disposizione_cilindri: motoTrovata.disposizione_cilindri,
      inclinazione_cilindri: motoTrovata.inclinazione_cilindri,
      inclinazione_cilindri_av: motoTrovata.inclinazione_cilindri_av,
      raffreddamento: motoTrovata.raffreddamento,
      cittaSelezionata: citta || null, // Aggiungi la città selezionata
      cittaDisponibili: cittaDisponibili, // Aggiungi le città disponibili
      concessionari: concessionariConRating.map(c => ({
        id: c.concessionari.id,
        _id: c.concessionari.id, // Per compatibilità con il frontend
        nome: c.concessionari.nome,
        citta: c.concessionari.citta,
        provincia: c.concessionari.provincia,
        via: c.concessionari.via,
        telefono: c.concessionari.telefono,
        email: c.concessionari.email,
        prezzo_speciale: c.prezzo_speciale,
        disponibile: c.disponibile,
        quantita: c.quantita,
        colore: c.colore,
        promozioni: c.promozioni, // JSONB con le promozioni
        foto_principale: c.foto_principale,
        note: c.note,
        immagineUrl: c.foto_principale || null,
        rating_medio: c.rating_medio,
        numero_recensioni: c.numero_recensioni
      }))
    }

    // Salva in cache (senza cittaSelezionata specifica)
    motoDetailCache.set(motoId, { data: { ...motoData, cittaSelezionata: null }, builtAt: Date.now() })
    
    return motoData
    
  } catch (error) {
    console.error('Errore API moto by slug:', error)
    // Se è già un errore H3 con statusCode, propagalo
    if ((error as any)?.statusCode) {
      throw error
    }
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore del server durante il recupero della moto.',
      data: (error as any)?.message
    })
  }
})
