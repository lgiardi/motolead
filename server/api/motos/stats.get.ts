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
      provincia: (query.provincia as string) || ''
    }

    const normalizeLocationKey = (value: any) => (value || '').toString().trim().toLowerCase()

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
        provincia: []
      }
    }
    
    // Ottimizzazione: carica tutti i concessionari in una singola query
    const motoIds = [...new Set(motos.map(m => m.id?.toString()).filter(Boolean))]
    
    // Recupera le righe di collegamento moto-concessionari (moto_id è UUID -> chunk per evitare URL troppo lungo)
    let linkRows: any[] = []
    const chunkSize = 75
    console.log(`🔍 Recupero collegamenti per ${motoIds.length} moto (in chunk da ${chunkSize})`)
    
    try {
      for (let i = 0; i < motoIds.length; i += chunkSize) {
        const chunk = motoIds.slice(i, i + chunkSize)
        // Recupera TUTTI i collegamenti (sia manuali che automatici)
        // Non filtrare per disponibile nella query: filtriamo dopo per includere anche NULL
        // Non filtrare per selezionata_manualmente: vogliamo tutte le moto collegate per le statistiche
        const { data: linkData, error: linkError } = await supabase
          .from('moto_concessionari')
          .select('moto_id, concessionario_id, disponibile')
          .in('moto_id', chunk)
        
        if (linkError) {
          console.error('❌ Errore linkRows stats (chunk):', linkError)
          continue
        }
        if (linkData && linkData.length) {
          linkRows.push(...linkData)
          console.log(`✅ Chunk ${i / chunkSize + 1}: recuperati ${linkData.length} collegamenti`)
        }
      }
      console.log(`📊 Totale collegamenti recuperati: ${linkRows.length}`)
    } catch (err) {
      console.error('❌ Errore fetch moto_concessionari stats, proseguo senza città collegate:', err)
      linkRows = []
    }
    
    // Recupera i concessionari coinvolti in una singola query (solo quelli collegati alle moto)
    const concessionarioIds = [...new Set((linkRows || []).map(r => r.concessionario_id).filter(Boolean))]
    console.log(`🔍 Trovati ${concessionarioIds.length} concessionari unici collegati alle moto`)
    
    let concessionariById = new Map()
    if (concessionarioIds.length > 0) {
      // NON filtrare per status='active': vogliamo includere TUTTI i concessionari collegati per le statistiche
      // Il filtro status verrà applicato solo quando mostriamo le moto, non per le statistiche
      const { data: concessionari, error: concError } = await supabase
        .from('concessionari')
        .select('id, citta, provincia, regione, status')
        .in('id', concessionarioIds)
      
      if (concessionari) {
        // Include sia 'active' che 'pending' per le statistiche (così vediamo anche quelli importati)
        // Escludi solo quelli con status esplicitamente 'inactive' o 'suspended'
        const concessionariValidi = concessionari.filter(c => 
          c.status === 'active' || c.status === 'pending'
        )
        const concessionariNonValidi = concessionari.filter(c => 
          c.status !== 'active' && c.status !== 'pending'
        )
        const concessionariSenzaCitta = concessionari.filter(c => !c.citta || c.citta.trim() === '')
        
        concessionariById = new Map(concessionariValidi.map(c => [c.id, c]))
        
        console.log(`✅ Recuperati ${concessionariValidi.length} concessionari validi (active/pending) su ${concessionari.length} totali`)
        if (concessionariNonValidi.length > 0) {
          console.warn(`⚠️ ${concessionariNonValidi.length} concessionari con status non valido esclusi:`, 
            [...new Set(concessionariNonValidi.map(c => c.status))])
        }
        if (concessionariSenzaCitta.length > 0) {
          console.warn(`⚠️ ${concessionariSenzaCitta.length} concessionari senza città:`, 
            concessionariSenzaCitta.slice(0, 5).map(c => ({ id: c.id, status: c.status })))
        }
      }
      if (concError) {
        console.error('❌ Error loading concessionari stats:', concError)
      }
    } else {
      console.warn('⚠️ Nessun concessionario collegato alle moto per calcolare le città')
      // Fallback: carica tutte le città dai concessionari attivi
      const { data: allConcessionari, error: allConcError } = await supabase
        .from('concessionari')
        .select('id, citta, provincia, regione, status')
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
    const provincia = {}

    // Prepara mappe per localizzazione (solo provincia)
    const provinciaLabelByKey = new Map<string, string>()
    const provinceByMotoId = new Map<string, Set<string>>()
    
    let linkRowsProcessed = 0
    let linkRowsSkippedDisponibile = 0
    let linkRowsSkippedNoConc = 0
    let linkRowsSkippedNoProvincia = 0
    let linkRowsAdded = 0
    
    if (linkRows && linkRows.length > 0) {
      linkRows.forEach(item => {
        linkRowsProcessed++
        
        // Include tutte le moto con disponibile = true o NULL (sia ordinabili che in pronta consegna)
        // NULL viene considerato come "disponibile" per compatibilità con moto collegate automaticamente
        const isDisponibile = item.disponibile !== false && item.disponibile !== 'false' && item.disponibile !== 0
        if (!isDisponibile) {
          linkRowsSkippedDisponibile++
          return
        }
        
        const conc = item.concessionario_id ? concessionariById.get(item.concessionario_id) : null
        if (!conc) {
          linkRowsSkippedNoConc++
          // Log solo i primi 3 per debug
          if (linkRowsSkippedNoConc <= 3) {
            console.warn(`⚠️ Collegamento senza concessionario attivo: moto_id=${item.moto_id}, concessionario_id=${item.concessionario_id}`)
          }
          return
        }
        
        const rawProvincia = (conc.provincia || '').toString().trim()
        
        if (!rawProvincia) {
          linkRowsSkippedNoProvincia++
          // Log solo i primi 3 per debug
          if (linkRowsSkippedNoProvincia <= 3) {
            console.warn(`⚠️ Concessionario senza provincia: id=${conc.id}, status=${conc.status}`)
          }
          return
        }
        
        const motoId = item.moto_id?.toString()
        if (!motoId) return
        
        // Provincia
        const provinciaKey = rawProvincia.toLowerCase()
        if (!provinciaLabelByKey.has(provinciaKey)) provinciaLabelByKey.set(provinciaKey, rawProvincia)
        if (!provinceByMotoId.has(motoId)) provinceByMotoId.set(motoId, new Set())
        provinceByMotoId.get(motoId)!.add(provinciaKey)
        
        linkRowsAdded++
      })
      
      console.log(`📊 Statistiche localizzazione: ${linkRowsProcessed} collegamenti processati, ${linkRowsAdded} localizzazioni aggiunte, ${linkRowsSkippedDisponibile} saltati (non disponibili), ${linkRowsSkippedNoConc} saltati (concessionario non attivo), ${linkRowsSkippedNoProvincia} saltati (senza provincia)`)
      console.log(`📍 Province: ${provinciaLabelByKey.size}`)

      // Fallback extra: se ci sono link ma nessuna provincia valida, usa i concessionari attivi/pending con marchi
      if (provinciaLabelByKey.size === 0) {
        const { data: allActiveConcessionari, error: allActiveError } = await supabase
          .from('concessionari')
          .select('id, provincia, status, marchi_trattati')
          .or('status.eq.active,status.eq.pending')
          .not('provincia', 'is', null)
          .neq('provincia', '')

        if (allActiveConcessionari && !allActiveError) {
          const concessionariConMarche = allActiveConcessionari.filter(c =>
            c.marchi_trattati && Array.isArray(c.marchi_trattati) && c.marchi_trattati.length > 0
          )
          concessionariConMarche.forEach(conc => {
            const rawProvincia = (conc.provincia || '').toString().trim()
            if (rawProvincia) {
              const provinciaKey = rawProvincia.toLowerCase()
              if (!provinciaLabelByKey.has(provinciaKey)) {
                provinciaLabelByKey.set(provinciaKey, rawProvincia)
              }
            }
          })
          console.log(`✅ Fallback extra: aggiunte ${provinciaLabelByKey.size} province dai concessionari attivi con marchi`)
        } else if (allActiveError) {
          console.warn('⚠️ Fallback extra province non riuscito:', allActiveError)
        }
      }
    } else {
      console.warn('⚠️ Nessun collegamento moto-concessionari trovato. Uso fallback: province dai concessionari attivi.')
      
      // FALLBACK: Se non ci sono collegamenti, mostra le province direttamente dai concessionari attivi
      // Questo è utile quando la sincronizzazione non è ancora stata eseguita
      if (concessionariById.size === 0 && concessionarioIds.length === 0) {
        // Se non abbiamo recuperato nessun concessionario, recuperali tutti quelli attivi con marche
        const { data: allActiveConcessionari, error: allActiveError } = await supabase
          .from('concessionari')
          .select('id, provincia, status, marchi_trattati')
          .or('status.eq.active,status.eq.pending')
          .not('provincia', 'is', null)
          .neq('provincia', '')
        
        if (allActiveConcessionari && !allActiveError) {
          // Filtra solo quelli con marche selezionate
          const concessionariConMarche = allActiveConcessionari.filter(c => 
            c.marchi_trattati && Array.isArray(c.marchi_trattati) && c.marchi_trattati.length > 0
          )
          
          concessionariById = new Map(concessionariConMarche.map(c => [c.id, c]))
          
          // Aggiungi le localizzazioni direttamente alle mappe
          concessionariConMarche.forEach(conc => {
            const rawProvincia = (conc.provincia || '').toString().trim()
            
            if (rawProvincia) {
              const provinciaKey = rawProvincia.toLowerCase()
              if (!provinciaLabelByKey.has(provinciaKey)) {
                provinciaLabelByKey.set(provinciaKey, rawProvincia)
              }
            }
          })
          
          console.log(`✅ Fallback: recuperate ${concessionariConMarche.length} concessionari attivi con marche, ${provinciaLabelByKey.size} province`)
        }
      } else {
        // Se abbiamo già recuperato i concessionari, aggiungi le loro localizzazioni
        concessionariById.forEach((conc, id) => {
          const rawProvincia = (conc.provincia || '').toString().trim()
          
          if (rawProvincia) {
            const provinciaKey = rawProvincia.toLowerCase()
            if (!provinciaLabelByKey.has(provinciaKey)) {
              provinciaLabelByKey.set(provinciaKey, rawProvincia)
            }
          }
        })
        console.log(`✅ Fallback: aggiunte ${provinciaLabelByKey.size} province dai concessionari già recuperati`)
      }
    }

    const filtroCilindrata = filters.cilindrata ? parseInt(filters.cilindrata) : null
    const filtroProvinciaKey = filters.provincia ? normalizeLocationKey(filters.provincia) : ''

    // Ottimizzazione: calcola tutte le statistiche in un'unica passata
    // Funzione helper efficiente con early return
    const matchesFilters = (moto: any, provinceSet: Set<string> | null, ccNorm: number | null, excludeKey: string): boolean => {
      if (excludeKey !== 'categoria' && filters.categoria && moto.categoria !== filters.categoria) return false
      if (excludeKey !== 'cilindrata' && filtroCilindrata && ccNorm !== filtroCilindrata) return false
      if (excludeKey !== 'marca' && filters.marca && moto.marca !== filters.marca) return false
      if (excludeKey !== 'modello' && filters.modello && moto.modello !== filters.modello) return false
      if (excludeKey !== 'allestimento' && filters.allestimento && moto.allestimento !== filters.allestimento) return false
      if (excludeKey !== 'provincia' && filtroProvinciaKey && (!provinceSet || !provinceSet.has(filtroProvinciaKey))) return false
      return true
    }
    
    // Pre-calcola i valori che vengono usati più volte per ogni moto
    motos.forEach(moto => {
      const motoId = moto.id?.toString()
      const provinceSet = motoId ? provinceByMotoId.get(motoId) : null
      const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)
      
      // Calcola i match per ogni dimensione (ognuna esclude se stessa)
      const matchesCategoria = matchesFilters(moto, provinceSet, ccNorm, 'categoria')
      const matchesMarca = matchesFilters(moto, provinceSet, ccNorm, 'marca')
      const matchesModello = matchesFilters(moto, provinceSet, ccNorm, 'modello')
      const matchesAllestimento = matchesFilters(moto, provinceSet, ccNorm, 'allestimento')
      const matchesCilindrata = matchesFilters(moto, provinceSet, ccNorm, 'cilindrata')
      const matchesProvincia = matchesFilters(moto, provinceSet, ccNorm, 'provincia')
      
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
      if (matchesProvincia && provinceSet && provinceSet.size > 0) {
        provinceSet.forEach(provinciaKey => {
          const label = provinciaLabelByKey.get(provinciaKey) || provinciaKey
          provincia[label] = (provincia[label] || 0) + 1
        })
      }
    })
    
    // Se non ci sono localizzazioni nel conteggio ma abbiamo localizzazioni disponibili (fallback),
    // aggiungile con count 0 così appaiono comunque nel filtro
    if (Object.keys(provincia).length === 0 && provinciaLabelByKey.size > 0) {
      provinciaLabelByKey.forEach((label) => {
        provincia[label] = 0
      })
      console.log(`✅ Aggiunte ${provinciaLabelByKey.size} province al filtro (senza conteggio, in attesa di sincronizzazione)`)
    }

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
      provincia: Object.entries(provincia)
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


