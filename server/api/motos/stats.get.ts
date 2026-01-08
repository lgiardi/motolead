import { createClient } from '@supabase/supabase-js'
import { getQuery } from 'h3'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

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

    const normalizeCityKey = (value: any) => (value || '').toString().trim().toLowerCase()

    const normalizeCilindrata = (cilindrata: any, modello: any = ''): number | null => {
      if (!cilindrata && !modello) return null

      // Prima controlla se nel modello c'è un numero
      if (modello) {
        const modelloStr = modello.toString()
        const numeroNelModello = modelloStr.match(/\d+/)
        if (numeroNelModello) {
          const numero = parseInt(numeroNelModello[0])
          // Se il numero è una cilindrata valida, usalo
          if (numero >= 50 && numero <= 2000) {
            return numero
          }
        }
      }

      // Se non c'è nel modello, usa la cilindrata numerica
      const cc = parseInt(cilindrata)
      if (!cc) return null

      // Raggruppa cilindrate simili (allineato a pages/index.vue)
      if (cc >= 120 && cc <= 130) return 125
      if (cc >= 150 && cc <= 160) return 150
      if (cc >= 200 && cc <= 250) return 250
      if (cc >= 300 && cc <= 350) return 300
      if (cc >= 400 && cc <= 450) return 400
      if (cc >= 500 && cc <= 550) return 500
      if (cc >= 600 && cc <= 650) return 600
      if (cc >= 700 && cc <= 750) return 700
      if (cc >= 800 && cc <= 850) return 800
      if (cc >= 900 && cc <= 950) return 900
      if (cc >= 1000 && cc <= 1100) return 1000
      if (cc >= 1200 && cc <= 1300) return 1200

      return cc
    }

    // OTTIMIZZAZIONE: Carica tutte le moto per statistiche accurate (senza limiti)
    // Usa paginazione per gestire grandi dataset
    let motos: any[] = []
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
      
      // Safety limit: non caricare più di 10000 moto per stats
      if (motos.length >= 10000) {
        console.log(`⚠️ Raggiunto limite sicurezza (10000 moto) per stats`)
        hasMore = false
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
    
    console.log(`✅ Caricate ${motos?.length || 0} moto per statistiche (ottimizzato)`)
    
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
    
    // Ottimizzazione: carica tutti i concessionari in una singola query
    const motoIds = [...new Set(motos.map(m => m.id?.toString()).filter(Boolean))]
    
    // Recupera le righe di collegamento moto-concessionari (moto_id è UUID -> chunk per evitare URL troppo lungo)
    let linkRows: any[] = []
    const chunkSize = 75
    try {
      for (let i = 0; i < motoIds.length; i += chunkSize) {
        const chunk = motoIds.slice(i, i + chunkSize)
        const { data: linkData, error: linkError } = await supabase
          .from('moto_concessionari')
          .select('moto_id, concessionario_id')
          .in('moto_id', chunk)
        
        if (linkError) {
          console.error('❌ Errore linkRows stats (chunk):', linkError)
          continue
        }
        if (linkData && linkData.length) {
          linkRows.push(...linkData)
        }
      }
    } catch (err) {
      console.error('❌ Errore fetch moto_concessionari stats, proseguo senza città collegate:', err)
      linkRows = []
    }
    
    // Recupera i concessionari coinvolti in una singola query (solo quelli collegati alle moto)
    const concessionarioIds = [...new Set((linkRows || []).map(r => r.concessionario_id).filter(Boolean))]
    let concessionariById = new Map()
    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, citta, status')
        .in('id', concessionarioIds)
        .eq('status', 'active')
      
      if (concessionari) {
        concessionariById = new Map(concessionari.map(c => [c.id, c]))
      }
      if (concError) {
        console.error('❌ Error loading concessionari stats:', concError)
      }
    } else {
      console.warn('⚠️ Nessun concessionario collegato alle moto per calcolare le città')
      // Fallback: carica tutte le città dai concessionari attivi
      const { data: allConcessionari, error: allConcError } = await supabase
        .from('concessionari')
        .select('id, citta, status')
        .eq('status', 'active')
      
      if (allConcessionari && !allConcError) {
        concessionariById = new Map(allConcessionari.map(c => [c.id, c]))
        console.log(`✅ Fallback: caricate ${allConcessionari.length} concessionari attivi per le città`)
      }
    }
    
    // Calcola le statistiche
    const categories = {}
    const cilindrate = {}
    const marche = {}
    const modelli = {}
    const allestimenti = {}
    const citta = {}

    // Prepara mappa moto_id -> set città (normalized) e label città
    const cityLabelByKey = new Map<string, string>()
    const citiesByMotoId = new Map<string, Set<string>>()
    if (linkRows && linkRows.length > 0) {
      linkRows.forEach(item => {
        const conc = item.concessionario_id ? concessionariById.get(item.concessionario_id) : null
        if (!conc) return
        const rawCity = (conc.citta || '').toString().trim()
        if (!rawCity) return
        const cityKey = rawCity.toLowerCase()
        if (!cityLabelByKey.has(cityKey)) cityLabelByKey.set(cityKey, rawCity)
        const motoId = item.moto_id?.toString()
        if (!motoId) return
        if (!citiesByMotoId.has(motoId)) citiesByMotoId.set(motoId, new Set())
        citiesByMotoId.get(motoId)!.add(cityKey)
      })
    }

    const filtroCilindrata = filters.cilindrata ? parseInt(filters.cilindrata) : null
    const filtroCittaKey = filters.citta ? normalizeCityKey(filters.citta) : ''

    const motoMatches = (moto: any, ignoreKey: keyof typeof filters) => {
      if (ignoreKey !== 'categoria' && filters.categoria && moto.categoria !== filters.categoria) return false

      if (ignoreKey !== 'cilindrata' && filtroCilindrata) {
        const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)
        if (ccNorm !== filtroCilindrata) return false
      }

      if (ignoreKey !== 'marca' && filters.marca && moto.marca !== filters.marca) return false
      if (ignoreKey !== 'modello' && filters.modello && moto.modello !== filters.modello) return false
      if (ignoreKey !== 'allestimento' && filters.allestimento && moto.allestimento !== filters.allestimento) return false

      if (ignoreKey !== 'citta' && filtroCittaKey) {
        const motoId = moto.id?.toString()
        const set = motoId ? citiesByMotoId.get(motoId) : null
        if (!set || !set.has(filtroCittaKey)) return false
      }

      return true
    }
    
    // Conteggi sincronizzati: ogni dimensione ignora il proprio filtro, ma applica tutti gli altri
    motos.forEach(moto => {
      // categorie
      if (motoMatches(moto, 'categoria') && moto.categoria) {
        categories[moto.categoria] = (categories[moto.categoria] || 0) + 1
      }
      // marche
      if (motoMatches(moto, 'marca') && moto.marca) {
        marche[moto.marca] = (marche[moto.marca] || 0) + 1
      }
      // modelli
      if (motoMatches(moto, 'modello') && moto.modello) {
        modelli[moto.modello] = (modelli[moto.modello] || 0) + 1
      }
      // allestimenti
      if (motoMatches(moto, 'allestimento') && moto.allestimento) {
        allestimenti[moto.allestimento] = (allestimenti[moto.allestimento] || 0) + 1
      }
      // cilindrate
      if (motoMatches(moto, 'cilindrata')) {
        const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)
        if (ccNorm) {
          cilindrate[ccNorm] = (cilindrate[ccNorm] || 0) + 1
        }
      }
      // città: conta le moto per ogni città disponibile, applicando gli altri filtri (ignorando città)
      if (motoMatches(moto, 'citta')) {
        const motoId = moto.id?.toString()
        const set = motoId ? citiesByMotoId.get(motoId) : null
        if (set && set.size > 0) {
          set.forEach(cityKey => {
            const label = cityLabelByKey.get(cityKey) || cityKey
            citta[label] = (citta[label] || 0) + 1
          })
        }
      }
    })
    
    return {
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
    
  } catch (error) {
    console.error('Errore API statistiche motos:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message
    })
  }
})


