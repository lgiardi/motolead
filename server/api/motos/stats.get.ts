import { getQuery } from 'h3'
import { getSupabaseClient, getSupabaseServiceClient } from '~/server/utils/supabase'
import { jsonbMarcheList, rowTrattaMarca } from '~/server/utils/concessionariPerMarcaAttivi'

/** Filtro geografico concessionari per `.or()` PostgREST (allineato a /api/motos). */
function buildConcessionariGeoOrString (likePattern: string, rawInput: string): string {
  const parts = [`citta.ilike.${likePattern}`, `provincia.ilike.${likePattern}`]
  const sigla = rawInput.replace(/\s/g, '').toUpperCase()
  if (sigla.length === 2 && /^[A-Z]{2}$/.test(sigla)) {
    parts.push(`provincia.eq.${sigla}`)
  }
  return parts.join(',')
}

const supabase = getSupabaseClient()
const supabaseService = getSupabaseServiceClient()

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const filters = {
      categoria: (query.categoria as string) || '',
      cilindrata: (query.cilindrata as string) || '',
      marca: (query.marca as string) || '',
      modello: (query.modello as string) || '',
      allestimento: (query.allestimento as string) || '',
      /** Filtro geografico: preferisci `provincia`; `citta` resta alias legacy (URL/query vecchie). */
      provincia: ((query.provincia as string) || (query.citta as string) || '').toString().trim()
    }

    const normalizeLocationKey = (value: any) => (value || '').toString().trim().toLowerCase()

    const normalizeCilindrata = (cilindrata: any, modello: any = ''): number | null => {
      if (!cilindrata && !modello) return null

      const bucketize = (cc: number) => {
        // Raggruppa cilindrate nelle fasce di mercato più usate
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

      // Prima controlla se nel modello c'è un numero
      if (modello) {
        const modelloStr = modello.toString()
        const numeroNelModello = modelloStr.match(/\d+/)
        if (numeroNelModello) {
          const numero = parseInt(numeroNelModello[0])
          // Se il numero è una cilindrata valida, usalo
          if (numero >= 50 && numero <= 2000) {
            return bucketize(numero)
          }
        }
      }

      // Se non c'è nel modello, usa la cilindrata numerica
      const cc = parseInt(cilindrata)
      if (!cc) return null

      return bucketize(cc)
    }

    const hasProvinciaFilter = !!filters.provincia

    // Carica le moto necessarie per calcolare i filtri
    let motos: any[] = []
    if (hasProvinciaFilter) {
      const locFiltro = filters.provincia
      let cityMotoIds: string[] | null = null
      // Coerente con /api/motos: filtro su città/provincia concessionario.
      const esc = locFiltro.replace(/\\/g, '\\\\').replace(/%/g, '\\%')
      const likePattern = `%${esc}%`
      const geoOr = buildConcessionariGeoOrString(likePattern, locFiltro)
      const { data: concForCity, error: concCityError } = await supabaseService
        .from('concessionari')
        .select('id')
        .or('status.eq.active,status.eq.pending')
        .or(geoOr)

      if (concCityError) {
        throw createError({
          statusCode: 500,
          statusMessage: 'Errore del server durante il recupero concessionari per provincia.',
          data: concCityError.message
        })
      }

      if (!concForCity || concForCity.length === 0) {
        const empty = {
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          provincie: []
        }
        return empty
      }

      const cityConcIds = concForCity.map(c => c.id)
      const motoIdSet = new Set<string>()
      const concChunkSize = 100
      for (let i = 0; i < cityConcIds.length; i += concChunkSize) {
        const chunk = cityConcIds.slice(i, i + concChunkSize)
        const { data: linkData, error: linkError } = await supabaseService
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
          linkData.forEach((l) => {
            if (l.moto_id) motoIdSet.add(String(l.moto_id))
          })
        }
      }

      cityMotoIds = Array.from(motoIdSet)
      if (cityMotoIds.length === 0) {
        const empty = {
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          provincie: []
        }
        return empty
      }

      const idsChunkSize = 75
      for (let i = 0; i < cityMotoIds.length; i += idsChunkSize) {
        const chunk = cityMotoIds.slice(i, i + idsChunkSize)
        const { data: motoChunk, error: motoChunkError } = await supabase
          .from('moto')
          .select('id, marca, modello, allestimento, categoria, cilindrata')
          .in('id', chunk)
          .eq('is_disponibile', true)
        if (motoChunkError) {
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero moto per statistiche.',
            data: motoChunkError.message
          })
        }
        if (motoChunk && motoChunk.length) {
          motos.push(...motoChunk)
        }
      }
    } else {
      const supabaseLimit = 1000
      let currentOffset = 0
      let hasMore = true
      while (hasMore) {
        const chunkQuery = supabase
          .from('moto')
          .select(`
            id,
            marca,
            modello,
            allestimento,
            categoria,
            cilindrata
          `)
          .eq('is_disponibile', true)
          .range(currentOffset, currentOffset + supabaseLimit - 1)

        const result = await chunkQuery
        if (result.error) {
          console.error('❌ Errore Supabase nel recupero moto per statistiche:', result.error)
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero delle statistiche.',
            data: result.error.message
          })
        }
        if (result.data && result.data.length > 0) {
          motos.push(...result.data)
          if (result.data.length < supabaseLimit) {
            hasMore = false
          } else {
            currentOffset += supabaseLimit
          }
        } else {
          hasMore = false
        }
        if (motos.length >= 10000) {
          hasMore = false
        }
      }
    }
    
    const motosError = null
    
    if (motosError) {
      console.error('❌ Errore Supabase nel recupero moto per statistiche:', motosError)
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore del server durante il recupero delle statistiche.',
        data: motosError.message
      })
    }
    
    if (!motos || motos.length === 0) {
      return {
        categorie: [],
        cilindrate: [],
        marche: [],
        modelli: [],
        allestimenti: [],
        provincie: []
      }
    }
    
    // Calcola le statistiche
    const categories = {}
    const cilindrate = {}
    const marche = {}
    const modelli = {}
    const allestimenti = {}
    const provincie = {}

    // Mappa etichette geografiche (chiave normalizzata → etichetta mostrata nel filtro)
    const geoLabelByKey = new Map<string, string>()
    const geoByMotoId = new Map<string, Set<string>>()
    
    if (hasProvinciaFilter) {
      const geoKey = normalizeLocationKey(filters.provincia)
      const geoLabel = filters.provincia
      geoLabelByKey.set(geoKey, geoLabel)
      provincie[geoLabel] = motos.length
      motos.forEach(moto => {
        const motoId = moto.id?.toString()
        if (!motoId) return
        geoByMotoId.set(motoId, new Set([geoKey]))
      })
    }

    const filtroCilindrata = filters.cilindrata ? parseInt(filters.cilindrata) : null
    const filtroProvinciaKey = filters.provincia ? normalizeLocationKey(filters.provincia) : ''

    // Ottimizzazione: calcola tutte le statistiche in un'unica passata
    // Funzione helper efficiente con early return
    const allestimentoMatches = (motoVal: unknown, filterVal: string) => {
      const a = (motoVal || '').toString().trim().toLowerCase()
      const b = (filterVal || '').toString().trim().toLowerCase()
      if (!b) return true
      return !!a && a.startsWith(b)
    }
    const matchesFilters = (moto: any, geoSet: Set<string> | null, ccNorm: number | null, excludeKey: string): boolean => {
      if (excludeKey !== 'categoria' && filters.categoria && moto.categoria !== filters.categoria) return false
      if (excludeKey !== 'cilindrata' && filtroCilindrata && ccNorm !== filtroCilindrata) return false
      if (excludeKey !== 'marca' && filters.marca && moto.marca !== filters.marca) return false
      if (excludeKey !== 'modello' && filters.modello && moto.modello !== filters.modello) return false
      if (excludeKey !== 'allestimento' && filters.allestimento && !allestimentoMatches(moto.allestimento, filters.allestimento)) return false
      if (excludeKey !== 'provincia' && filtroProvinciaKey && (!geoSet || !geoSet.has(filtroProvinciaKey))) return false
      return true
    }
    
    // Pre-calcola i valori che vengono usati più volte per ogni moto
    motos.forEach(moto => {
      const motoId = moto.id?.toString()
      const geoSet = motoId ? geoByMotoId.get(motoId) : null
      const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)
      
      // Calcola i match per ogni dimensione (ognuna esclude se stessa)
      const matchesCategoria = matchesFilters(moto, geoSet, ccNorm, 'categoria')
      const matchesMarca = matchesFilters(moto, geoSet, ccNorm, 'marca')
      const matchesModello = matchesFilters(moto, geoSet, ccNorm, 'modello')
      const matchesAllestimento = matchesFilters(moto, geoSet, ccNorm, 'allestimento')
      const matchesCilindrata = matchesFilters(moto, geoSet, ccNorm, 'cilindrata')
      const matchesProvincia = matchesFilters(moto, geoSet, ccNorm, 'provincia')
      
      // Aggiorna i conteggi solo se matcha
      if (matchesCategoria && moto.categoria) {
        categories[moto.categoria] = (categories[moto.categoria] || 0) + 1
      }
      if (matchesMarca && moto.marca) {
        marche[moto.marca] = (marche[moto.marca] || 0) + 1
      }
      if (matchesModello && moto.modello) {
        modelli[moto.modello] = (modelli[moto.modello] || 0) + 1
      }
      if (matchesAllestimento && moto.allestimento) {
        allestimenti[moto.allestimento] = (allestimenti[moto.allestimento] || 0) + 1
      }
      if (matchesCilindrata && ccNorm) {
        cilindrate[ccNorm] = (cilindrate[ccNorm] || 0) + 1
      }
      if (matchesProvincia && geoSet && geoSet.size > 0) {
        geoSet.forEach(geoKey => {
          const label = geoLabelByKey.get(geoKey) || geoKey
          provincie[label] = (provincie[label] || 0) + 1
        })
      }
    })
    
    // Se non ci sono localizzazioni nel conteggio ma abbiamo etichette disponibili (fallback),
    // aggiungile con count 0 così appaiono comunque nel filtro
    if (Object.keys(provincie).length === 0 && geoLabelByKey.size > 0) {
      geoLabelByKey.forEach((label) => {
        provincie[label] = 0
      })
    }

    // Province (o città se provincia assente) dai concessionari con marchi — service role (RLS può bloccare l’anon)
    const { data: allConcessionariWithBrands, error: allConcessionariError } = await supabaseService
      .from('concessionari')
      .select('citta, provincia, status, marche_ufficiali')
      .or('status.eq.active,status.eq.pending')

    if (allConcessionariError) {
      console.error('❌ Errore recupero province concessionari:', allConcessionariError)
    } else if (allConcessionariWithBrands) {
      const marcaFiltro = (filters.marca || '').toString().trim()
      const validConcessionari = allConcessionariWithBrands.filter((c) => {
        if (!jsonbMarcheList(c.marche_ufficiali).length) return false
        if (marcaFiltro && !rowTrattaMarca(c, marcaFiltro)) return false
        return true
      })
      validConcessionari.forEach((conc) => {
        const rawLabel = ((conc.provincia || '') as string).toString().trim() || ((conc.citta || '') as string).toString().trim()
        if (!rawLabel) return
        const key = rawLabel.toLowerCase()
        if (!geoLabelByKey.has(key)) {
          geoLabelByKey.set(key, rawLabel)
        }
        if (!hasProvinciaFilter) {
          provincie[rawLabel] = (provincie[rawLabel] || 0) + 1
        }
      })
    }

    if (hasProvinciaFilter && geoLabelByKey.size > 0) {
      geoLabelByKey.forEach((label) => {
        if (provincie[label] == null) provincie[label] = 0
      })
    }

    const response = {
      categorie: Object.entries(categories)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      cilindrate: Object.entries(cilindrate)
        .map(([value, count]) => ({ value: parseInt(value), count }))
        .sort((a, b) => a.value - b.value),
      marche: Object.entries(marche)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      modelli: Object.entries(modelli)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      allestimenti: Object.entries(allestimenti)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      provincie: Object.entries(provincie)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name))
    }
    return response
    
  } catch (error) {
    console.error('Errore API statistiche motos:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message
    })
  }
})


