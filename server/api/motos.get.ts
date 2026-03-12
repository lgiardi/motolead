import { getQuery } from 'h3'
import { getSupabaseClient, getSupabaseServiceClient } from '~/server/utils/supabase'
import { normalizeImageUrl, normalizeImageUrls } from '~/server/utils/normalizeImageUrl'


const normalizeCilindrata = (cilindrata: any, modello: any = ''): number | null => {
  if (!cilindrata && !modello) return null

  const bucketize = (cc: number) => {
    const buckets = [
      { min: 1, max: 80, value: 50 },
      { min: 81, max: 170, value: 125 },
      { min: 171, max: 300, value: 300 },
      { min: 301, max: 500, value: 500 },
      { min: 501, max: 650, value: 650 },
      { min: 651, max: 800, value: 800 },
      { min: 801, max: 1000, value: 1000 },
      { min: 1001, max: 1300, value: 1300 },
      { min: 1301, max: 10000, value: 1400 }
    ]
    for (const b of buckets) {
      if (cc >= b.min && cc <= b.max) return b.value
    }
    return cc
  }

  if (modello) {
    const modelloStr = modello.toString()
    const numeroNelModello = modelloStr.match(/\d+/)
    if (numeroNelModello) {
      const numero = parseInt(numeroNelModello[0])
      if (numero >= 50 && numero <= 2000) {
        return bucketize(numero)
      }
    }
  }

  const cc = parseInt(cilindrata)
  if (!cc) return null
  return bucketize(cc)
}

const normalizeBrandName = (value?: string | null) =>
  (value || '')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const categoryToSlug = (categoria: string): string => {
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
    'Touring': 'touring',
    'Altro': 'moto',
    'Moto': 'moto'
  }
  return categoryMap[categoria] || categoria.toLowerCase().replace(/\s+/g, '-')
}

const slugify = (value: any): string =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const createSlug = (marca: string, modello: string): string => {
  if (!marca || !modello) return ''
  const marcaSlug = slugify(marca)
  const modelloSlug = slugify(modello)
  return [marcaSlug, modelloSlug].filter(Boolean).join('-')
}

/** Pattern ILIKE per allestimento (prefix match: evita eq esatto che fallisce se DB ha valore più lungo) */
const allestimentoLikePattern = (v: string) => {
  const s = String(v || '').trim()
  if (!s) return ''
  return s.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_') + '%'
}

const allestimentoMatches = (motoVal: unknown, filterVal: string) => {
  const a = (motoVal || '').toString().trim().toLowerCase()
  const b = (filterVal || '').toString().trim().toLowerCase()
  if (!b) return true
  return !!a && a.startsWith(b)
}

export default defineEventHandler(async (event) => {
  try {
    const supabase = getSupabaseClient()
    const supabaseService = getSupabaseServiceClient()
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 12
    const offset = (page - 1) * limit
    
    // Filtri opzionali
    const categoria = query.categoria as string
    const cilindrataRaw = (query.cilindrata as string) || ''
    const cilindrataFilter = parseInt(cilindrataRaw)
    const hasCilindrataFilter = Number.isFinite(cilindrataFilter)
    const marca = query.marca as string
    const modello = query.modello as string
    const allestimento = query.allestimento as string
    const cittaRaw = query.citta as string
    const citta = cittaRaw ? cittaRaw.trim() : ''
    const sortBy = (query.sort as string) || 'marca'

    const hasLocationFilter = citta
    let motos: any[] = []
    let motosError: any = null
    let count: number | null = null

    if (hasLocationFilter && citta) {
      const cittaFiltro = citta.trim()
      if (!cittaFiltro) {
        const empty = {
          data: [],
          total: 0,
          page: 1,
          limit,
          hasMore: false
        }
        return empty
      }

      let cityMotoIds: string[] | null = null
      const { data: concForCity, error: concCityError } = await supabase
        .from('concessionari')
        .select('id')
        .or('status.eq.active,status.eq.pending')
        .eq('citta', cittaFiltro)

      if (concCityError) {
        throw createError({
          statusCode: 500,
          statusMessage: 'Errore del server durante il recupero concessionari per città.',
          data: concCityError.message
        })
      }

      if (!concForCity || concForCity.length === 0) {
        const empty = {
          data: [],
          total: 0,
          page: 1,
          limit,
          hasMore: false
        }
        return empty
      }

      const cityConcIds = concForCity.map(c => c.id)
      const motoIdSet = new Set<string>()
      const concChunkSize = 200
      for (let i = 0; i < cityConcIds.length; i += concChunkSize) {
        const chunk = cityConcIds.slice(i, i + concChunkSize)
        const { data: linkData, error: linkError } = await supabase
          .from('moto_concessionari')
          .select('moto_id, disponibile')
          .in('concessionario_id', chunk)
        if (linkError) {
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero collegamenti moto-concessionari.',
            data: linkError.message
          })
        }
        if (linkData && linkData.length) {
          linkData.forEach(l => {
            const isDisponibile = l.disponibile !== false && l.disponibile !== 'false' && l.disponibile !== 0
            if (isDisponibile && l.moto_id) motoIdSet.add(String(l.moto_id))
          })
        }
      }

      cityMotoIds = Array.from(motoIdSet)

      if (cityMotoIds.length === 0) {
        const empty = {
          data: [],
          total: 0,
          page: 1,
          limit,
          hasMore: false
        }
        return empty
      }

      // Filtra moto per gli altri filtri usando solo le moto della città
      let matchedIds: string[] | null = null
      const idsChunkSize = 150
      const computedIds: string[] = []
      for (let i = 0; i < cityMotoIds.length; i += idsChunkSize) {
        const chunk = cityMotoIds.slice(i, i + idsChunkSize)
        const { data: motoChunk, error: motoChunkError } = await supabase
          .from('moto')
          .select('id, marca, modello, allestimento, categoria, cilindrata, is_disponibile')
          .in('id', chunk)
          .eq('is_disponibile', true)
        if (motoChunkError) {
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero moto.',
            data: motoChunkError.message
          })
        }
        if (motoChunk && motoChunk.length) {
          motoChunk.forEach(m => {
            if (categoria && m.categoria !== categoria) return
            if (hasCilindrataFilter) {
              const normalized = normalizeCilindrata(m.cilindrata, m.modello)
              if (normalized !== cilindrataFilter) return
            }
            if (marca && m.marca !== marca) return
            if (modello && m.modello !== modello) return
            if (allestimento && !allestimentoMatches(m.allestimento, allestimento)) return
            computedIds.push(String(m.id))
          })
        }
      }
      computedIds.sort()
      matchedIds = computedIds

      count = matchedIds.length

      const pageIds = matchedIds.slice(offset, offset + limit)
      if (pageIds.length === 0) {
        const empty = {
          data: [],
          total: count,
          page,
          limit,
          hasMore: false
        }
        return empty
      }

      const { data: pageMotos, error: pageMotosError } = await supabase
        .from('moto')
        .select(`
          id,
          marca,
          modello,
          allestimento,
          categoria,
          cilindrata,
          prezzo,
          immagine_copertina,
          immagini_gallery,
          is_disponibile,
          is_promozione
        `)
        .in('id', pageIds)
        .eq('is_disponibile', true)

      if (pageMotosError) {
        throw createError({
          statusCode: 500,
          statusMessage: 'Errore del server durante il recupero moto (pagina).',
          data: pageMotosError.message
        })
      }

      motos = (pageMotos || []).sort((a, b) => {
        if (sortBy === 'prezzo') return (a.prezzo || 0) - (b.prezzo || 0)
        if (sortBy === 'cilindrata') return (a.cilindrata || 0) - (b.cilindrata || 0)
        return (a.marca || '').localeCompare(b.marca || '')
      })
    } else if (hasCilindrataFilter) {
      let matchedIds: string[] | null = null
      const supabaseLimit = 1000
      let scanOffset = 0
      let hasMoreScan = true
      const computedIds: string[] = []
      while (hasMoreScan) {
        let baseQuery = supabase
          .from('moto')
          .select('id, marca, modello, allestimento, categoria, cilindrata')
          .eq('is_disponibile', true)
          .range(scanOffset, scanOffset + supabaseLimit - 1)

        if (categoria) {
          baseQuery = baseQuery.eq('categoria', categoria)
        }
        if (marca) {
          baseQuery = baseQuery.eq('marca', marca)
        }
        if (modello) {
          baseQuery = baseQuery.eq('modello', modello)
        }
        if (allestimento) {
          baseQuery = baseQuery.ilike('allestimento', allestimentoLikePattern(allestimento))
        }

        const result = await baseQuery
        if (result.error) {
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero moto.',
            data: result.error.message
          })
        }
        if (result.data && result.data.length) {
          result.data.forEach(m => {
            const normalized = normalizeCilindrata(m.cilindrata, m.modello)
            if (normalized !== cilindrataFilter) return
            computedIds.push(String(m.id))
          })
          if (result.data.length < supabaseLimit) {
            hasMoreScan = false
          } else {
            scanOffset += supabaseLimit
          }
        } else {
          hasMoreScan = false
        }
      }

      computedIds.sort()
      matchedIds = computedIds

      count = matchedIds.length
      const pageIds = matchedIds.slice(offset, offset + limit)
      if (pageIds.length === 0) {
        const empty = {
          data: [],
          total: count,
          page,
          limit,
          hasMore: false
        }
        return empty
      }

      const { data: pageMotos, error: pageMotosError } = await supabase
        .from('moto')
        .select(`
          id,
          marca,
          modello,
          allestimento,
          categoria,
          cilindrata,
          prezzo,
          immagine_copertina,
          immagini_gallery,
          is_disponibile,
          is_promozione
        `)
        .in('id', pageIds)
        .eq('is_disponibile', true)

      if (pageMotosError) {
        throw createError({
          statusCode: 500,
          statusMessage: 'Errore del server durante il recupero moto (pagina).',
          data: pageMotosError.message
        })
      }

      motos = (pageMotos || []).sort((a, b) => {
        if (sortBy === 'prezzo') return (a.prezzo || 0) - (b.prezzo || 0)
        if (sortBy === 'cilindrata') return (a.cilindrata || 0) - (b.cilindrata || 0)
        return (a.marca || '').localeCompare(b.marca || '')
      })
    } else {
      // Comportamento normale: paginazione diretta senza filtro città
      let motosQuery = supabase
        .from('moto')
        .select(`
          id,
          marca,
          modello,
          allestimento,
          categoria,
          cilindrata,
          prezzo,
          immagine_copertina,
          immagini_gallery,
          is_disponibile,
          is_promozione
        `, { count: 'exact' })
        .eq('is_disponibile', true)
      
      if (categoria) {
        motosQuery = motosQuery.eq('categoria', categoria)
      }
      if (marca) {
        motosQuery = motosQuery.eq('marca', marca)
      }
      if (modello) {
        motosQuery = motosQuery.eq('modello', modello)
      }
      if (allestimento) {
        motosQuery = motosQuery.ilike('allestimento', allestimentoLikePattern(allestimento))
      }
      if (hasCilindrataFilter) {
        // Fallback: filtro diretto solo se cilindrata è numerica e non normalizzata da modello
        motosQuery = motosQuery.eq('cilindrata', cilindrataRaw)
      }

      if (sortBy === 'prezzo') {
        motosQuery = motosQuery.order('prezzo', { ascending: true, nullsFirst: false })
      } else if (sortBy === 'cilindrata') {
        motosQuery = motosQuery.order('cilindrata', { ascending: true, nullsFirst: false })
      } else {
        motosQuery = motosQuery.order('marca', { ascending: true })
      }

      motosQuery = motosQuery.range(offset, offset + limit - 1)
      const motosResult = await motosQuery
      motos = motosResult.data || []
      motosError = motosResult.error
      count = motosResult.count
    }
    
    if (motosError) {
      console.error('❌ Errore Supabase nel recupero moto:', motosError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore del server durante il recupero delle moto.',
        data: motosError.message
      })
    }
    
    if (!motos || motos.length === 0) {
      // Test: verifica se ci sono moto nel database (senza filtri)
      const testQuery = await supabase
        .from('moto')
        .select('id', { count: 'exact', head: true })
        .eq('is_disponibile', true)
        .limit(1)

      const empty = {
        data: [],
        total: 0,
        page: 1,
        limit: limit < 10000 ? limit : 0,
        hasMore: false
      }
      return empty
    }
    
    // Query 2+3+loghi in parallelo: links, concessionari (prefetch tutti attivi), loghi marche
    const motoIds = motos.map(m => m.id.toString())
    const chunkSize = 150

    // Fetch links e loghi in parallelo
    const fetchLinks = async () => {
      const rows: any[] = []
      try {
        for (let i = 0; i < motoIds.length; i += chunkSize) {
          const chunk = motoIds.slice(i, i + chunkSize)
          const { data, error: linkError } = await supabase
            .from('moto_concessionari')
            .select('moto_id, concessionario_id, disponibile, selezionata_manualmente, stato_consegna, test_ride')
            .in('moto_id', chunk)
          if (linkError) continue
          if (data && data.length) rows.push(...data)
        }
      } catch {
        // prosegui senza collegamenti
      }
      return rows
    }

    const fetchLoghi = async () => {
      const { data: marcheData } = await supabaseService
        .from('marche')
        .select('marca, logo_marca')
      const map = new Map<string, string>()
      ;(marcheData || []).forEach((row: any) => {
        if (row?.marca && row?.logo_marca) map.set(String(row.marca), row.logo_marca)
      })
      return map
    }

    const [linkRows, marcheMap] = await Promise.all([fetchLinks(), fetchLoghi()])

    // Query 3: Recupera concessionari coinvolti (dopo aver ottenuto i link)
    const concessionarioIds = [...new Set(linkRows.map((r: any) => r.concessionario_id).filter(Boolean))]
    let concessionariById = new Map()

    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, nome, citta, comune, provincia, regione, telefono, email, status, ragione_sociale, cap, tipo_concessionario')
        .in('id', concessionarioIds)
      if (!concError && concessionari) {
        const concessionariAttivi = concessionari.filter(c => c.status === 'active')
        concessionariById = new Map(concessionariAttivi.map(c => [c.id, c]))
      }
    }

    // Mappa moto_id -> concessionari (in memoria)
    const concessionariByMotoId = new Map()
    if (linkRows && linkRows.length > 0) {
      linkRows.forEach(item => {
        const conc = item.concessionario_id ? concessionariById.get(item.concessionario_id) : null
        if (!conc) return
        
        // Include tutte le moto con disponibile = true o NULL (sia ordinabili che in pronta consegna)
        const isDisponibile = item.disponibile !== false && item.disponibile !== 'false' && item.disponibile !== 0
        if (!isDisponibile) return
        
        const motoId = item.moto_id?.toString()
        if (!motoId) return
        
        if (!concessionariByMotoId.has(motoId)) {
          concessionariByMotoId.set(motoId, new Map())
        }
        const lista = concessionariByMotoId.get(motoId)
        const concId = conc.id
        const statoConsegna = item.stato_consegna || 'ordinabili'
        
        // Evita doppioni: se già presente, preferisci in_pronta_consegna > in_arrivo > ordinabili
        if (lista.has(concId)) {
          const esistente = lista.get(concId)
          const ordine = { in_pronta_consegna: 3, in_arrivo: 2, ordinabili: 1 }
          if ((ordine[statoConsegna as keyof typeof ordine] || 0) <= (ordine[esistente.stato_consegna as keyof typeof ordine] || 0)) return
        }
        
        if (conc.citta && conc.citta.trim() !== '') {
          const testRide = item.test_ride === true || item.test_ride === 'true' // true solo se esplicitamente impostato dal concessionario
          const tipoConc = conc.tipo_concessionario || null
          lista.set(concId, {
            _id: conc.id,
            id: conc.id,
            nome: conc.nome,
            citta: conc.citta.trim(),
            tipo_concessionario: tipoConc,
            comune: conc.comune?.trim() || null,
            provincia: conc.provincia || null,
            regione: conc.regione || null,
            telefono: conc.telefono || null,
            email: conc.email || null,
            ragione_sociale: conc.ragione_sociale || null,
            cap: conc.cap || null,
            stato_consegna: statoConsegna,
            test_ride: testRide
          })
        }
      })
      // Converti Map -> array per ogni moto
      concessionariByMotoId.forEach((m, motoId) => {
        concessionariByMotoId.set(motoId, Array.from(m.values()))
      })
    }
    
    // Associa i concessionari alle moto
    // IMPORTANTE: Restituisci TUTTE le moto, anche quelle senza concessionari
    const motosWithConcessionari = motos.map((moto) => {
      const motoId = moto.id.toString()
      const logoMarca = marcheMap.get(moto.marca) || null
      const categoriaSlug = categoryToSlug(moto.categoria)
      const slug = createSlug(moto.marca, moto.modello)
      const concessionari = (concessionariByMotoId.get(motoId) || []).map(conc => {
        return {
          ...conc,
          // Mantieni citta da concessionari (provincia estesa) per coerenza filtro
          citta: conc.citta,
          comune: conc.comune,
          provincia: conc.provincia || null,
          cap: conc.cap || null,
          telefono: conc.telefono || null,
          email: conc.email || null,
          sito_web: null,
          rating_medio: null,
          numero_recensioni: 0,
          google_place_id: null,
          recensioni_google: false,
          foto_urls: [],
          orari_apertura: null
        }
      })
      
      return {
        _id: moto.id,
        id: moto.id,
        marca: moto.marca,
        logo_marca: logoMarca,
        logoMarca: logoMarca,
        modello: moto.modello,
        allestimento: moto.allestimento,
        categoria: moto.categoria,
        categoria_slug: categoriaSlug,
        slug,
        cilindrata: moto.cilindrata,
        prezzo: moto.prezzo,
        immagineUrl: normalizeImageUrl(moto.immagine_copertina),
        immaginiGallery: normalizeImageUrls((moto as any).immagini_gallery),
        concessionariCount: concessionari.length,
        concessionari: concessionari // Array vuoto se non ci sono concessionari
      }
    })
    
    let filteredMotos = motosWithConcessionari
    const totalBeforePagination = filteredMotos.length

    // Calcola total e hasMore correttamente
    let total: number
    let hasMore: boolean
    
    total = (count != null) ? count : totalBeforePagination
    hasMore = (offset + limit) < total
    
    const response = {
      data: filteredMotos,
      total,
      page: limit < 10000 ? page : 1,
      limit: limit < 10000 ? limit : filteredMotos.length,
      hasMore
    }
    return response
    
  } catch (error: any) {
    console.error('❌ Errore API motos:', error)
    console.error('❌ Stack trace:', error.stack)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message || String(error)
    })
  }
})
