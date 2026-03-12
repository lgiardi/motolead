import { getQuery } from 'h3'
import { getSupabaseClient } from '~/server/utils/supabase'

const supabase = getSupabaseClient()

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const filters = {
      categoria: (query.categoria as string) || '',
      cilindrata: (query.cilindrata as string) || '',
      marca: (query.marca as string) || '',
      modello: (query.modello as string) || '',
      allestimento: (query.allestimento as string) || '',
      citta: (query.citta as string) || ''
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

    const hasCittaFilter = !!(filters.citta && filters.citta.trim())

    // Carica le moto necessarie per calcolare i filtri
    let motos: any[] = []
    if (hasCittaFilter) {
      const cittaFiltro = filters.citta.trim()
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
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          citta: []
        }
        return empty
      }

      const cityConcIds = concForCity.map(c => c.id)
      const motoIdSet = new Set<string>()
      const concChunkSize = 100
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
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          citta: []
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
        citta: []
      }
    }
    
    // Calcola le statistiche
    const categories = {}
    const cilindrate = {}
    const marche = {}
    const modelli = {}
    const allestimenti = {}
    const citta = {}

    // Prepara mappe per localizzazione (solo città)
    const cittaLabelByKey = new Map<string, string>()
    const cittaByMotoId = new Map<string, Set<string>>()
    
    if (hasCittaFilter) {
      const cittaKey = normalizeLocationKey(filters.citta)
      const cittaLabel = filters.citta.trim()
      cittaLabelByKey.set(cittaKey, cittaLabel)
      citta[cittaLabel] = motos.length
      motos.forEach(moto => {
        const motoId = moto.id?.toString()
        if (!motoId) return
        cittaByMotoId.set(motoId, new Set([cittaKey]))
      })
    }

    const filtroCilindrata = filters.cilindrata ? parseInt(filters.cilindrata) : null
    const filtroCittaKey = filters.citta ? normalizeLocationKey(filters.citta) : ''

    // Ottimizzazione: calcola tutte le statistiche in un'unica passata
    // Funzione helper efficiente con early return
    const allestimentoMatches = (motoVal: unknown, filterVal: string) => {
      const a = (motoVal || '').toString().trim().toLowerCase()
      const b = (filterVal || '').toString().trim().toLowerCase()
      if (!b) return true
      return !!a && a.startsWith(b)
    }
    const matchesFilters = (moto: any, cittaSet: Set<string> | null, ccNorm: number | null, excludeKey: string): boolean => {
      if (excludeKey !== 'categoria' && filters.categoria && moto.categoria !== filters.categoria) return false
      if (excludeKey !== 'cilindrata' && filtroCilindrata && ccNorm !== filtroCilindrata) return false
      if (excludeKey !== 'marca' && filters.marca && moto.marca !== filters.marca) return false
      if (excludeKey !== 'modello' && filters.modello && moto.modello !== filters.modello) return false
      if (excludeKey !== 'allestimento' && filters.allestimento && !allestimentoMatches(moto.allestimento, filters.allestimento)) return false
      if (excludeKey !== 'citta' && filtroCittaKey && (!cittaSet || !cittaSet.has(filtroCittaKey))) return false
      return true
    }
    
    // Pre-calcola i valori che vengono usati più volte per ogni moto
    motos.forEach(moto => {
      const motoId = moto.id?.toString()
      const cittaSet = motoId ? cittaByMotoId.get(motoId) : null
      const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)
      
      // Calcola i match per ogni dimensione (ognuna esclude se stessa)
      const matchesCategoria = matchesFilters(moto, cittaSet, ccNorm, 'categoria')
      const matchesMarca = matchesFilters(moto, cittaSet, ccNorm, 'marca')
      const matchesModello = matchesFilters(moto, cittaSet, ccNorm, 'modello')
      const matchesAllestimento = matchesFilters(moto, cittaSet, ccNorm, 'allestimento')
      const matchesCilindrata = matchesFilters(moto, cittaSet, ccNorm, 'cilindrata')
      const matchesCitta = matchesFilters(moto, cittaSet, ccNorm, 'citta')
      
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
      if (matchesCitta && cittaSet && cittaSet.size > 0) {
        cittaSet.forEach(cittaKey => {
          const label = cittaLabelByKey.get(cittaKey) || cittaKey
          citta[label] = (citta[label] || 0) + 1
        })
      }
    })
    
    // Se non ci sono localizzazioni nel conteggio ma abbiamo localizzazioni disponibili (fallback),
    // aggiungile con count 0 così appaiono comunque nel filtro
    if (Object.keys(citta).length === 0 && cittaLabelByKey.size > 0) {
      cittaLabelByKey.forEach((label) => {
        citta[label] = 0
      })
    }

    // Città dal catalogo concessionari con marchi trattati (fonte principale per il filtro città)
    const { data: allConcessionariWithBrands, error: allConcessionariError } = await supabase
      .from('concessionari')
      .select('citta, status, marchi_trattati')
      .or('status.eq.active,status.eq.pending')
      .not('citta', 'is', null)
      .neq('citta', '')

    if (allConcessionariError) {
      console.error('❌ Errore recupero città concessionari:', allConcessionariError)
    } else if (allConcessionariWithBrands) {
      const validConcessionari = allConcessionariWithBrands.filter(c =>
        c.marchi_trattati && Array.isArray(c.marchi_trattati) && c.marchi_trattati.length > 0
      )
      validConcessionari.forEach(conc => {
        const rawCitta = (conc.citta || '').toString().trim()
        if (!rawCitta) return
        const key = rawCitta.toLowerCase()
        if (!cittaLabelByKey.has(key)) {
          cittaLabelByKey.set(key, rawCitta)
        }
        if (!hasCittaFilter) {
          citta[rawCitta] = (citta[rawCitta] || 0) + 1
        }
      })
    }

    if (hasCittaFilter && cittaLabelByKey.size > 0) {
      cittaLabelByKey.forEach((label) => {
        if (citta[label] == null) citta[label] = 0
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
      citta: Object.entries(citta)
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


