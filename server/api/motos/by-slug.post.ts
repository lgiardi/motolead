import { getSupabaseClient, getSupabaseServiceClient } from '~/server/utils/supabase'
import { normalizeImageUrl, normalizeImageUrls } from '~/server/utils/normalizeImageUrl'
import {
  CONCESSIONARI_COLS_SCHEDA_MOTO,
  buildSchedaRigaOrdinazioneSenzaMotoConcessionari,
  concessionarioIdoneoVenditaMoto,
  fetchAllActiveConcessionariForMarcheScan,
  fetchSedeVenditaFlagsForConcessionari,
  normalizeMarcaKey
} from '~/server/utils/concessionariPerMarcaAttivi'
import { fetchCategoriaCandidatesForSlug } from '~/server/utils/categorieMotoHelpers'
import { sitoWebFallbackDaConcessionario } from '~/server/utils/sitoWebConcessionario'

const supabase = getSupabaseClient()
// Client separato con SERVICE_ROLE_KEY per leggere la cache Google Places
const supabaseServiceRole = getSupabaseServiceClient()

// Funzione per creare slug da marca e modello
function createSlug(marca: string, modello: string): string {
  if (!marca || !modello) return ''

  const slugify = (value: string): string =>
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')

  const marcaSlug = slugify(marca)
  const modelloSlug = slugify(modello)

  return [marcaSlug, modelloSlug].filter(Boolean).join('-')
}

function normalizeSlug(value: any): string {
  if (!value) return ''
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function normalizeCategoriaSlug(categoria: string): string {
  if (!categoria) return 'moto'
  return categoria.toLowerCase().replace(/\s+/g, '-')
}

// Funzione per normalizzare gli ID (UUID) in modo consistente
// Normalizza a lowercase e mantiene i trattini per garantire matching corretto
function normalizeId(id: any): string {
  if (!id) return ''
  const idStr = String(id).trim()
  // Se è un UUID, normalizza a lowercase mantenendo i trattini
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr)) {
    return idStr.toLowerCase()
  }
  // Altrimenti ritorna lowercase
  return idStr.toLowerCase()
}

function normalizeText(value: any): string {
  if (!value) return ''
  return String(value).trim().toLowerCase()
}

function safeJsonParse(value: any, fallback: any = null) {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string') {
    try {
      return JSON.parse(value)
    } catch (e) {
      return fallback
    }
  }
  return value
}

async function getMotoIdByCategoriaESlug(categoriaSlug: string, motoSlug: string): Promise<string | null> {
  const categoriaNorm = normalizeCategoriaSlug(categoriaSlug)
  const categoriaCandidates = await fetchCategoriaCandidatesForSlug(supabaseServiceRole, categoriaSlug)
  const motoSlugNorm = normalizeSlug(motoSlug)
  // Ricostruisci indice SOLO per la categoria richiesta
  let motos: any[] | null = null
  let error: any = null

  // 1) tentativo diretto: categoria mappata (scooter -> ruote alte/basse)
  if (categoriaCandidates.length > 0) {
    const res1 = await supabaseServiceRole
      .from('moto')
      .select('id, marca, modello, categoria')
      .in('categoria', categoriaCandidates)
    motos = res1.data || null
    error = res1.error
  }

  // 2) fallback: categoria in DB potrebbe avere spazi/varianti
  if ((!motos || motos.length === 0) && !error) {
    const categoriaSpazi = categoriaNorm.replace(/-/g, ' ')
    const res2 = await supabaseServiceRole
      .from('moto')
      .select('id, marca, modello, categoria')
      .ilike('categoria', categoriaSpazi)
    motos = res2.data || null
    error = res2.error
  }

  if (error) {
    console.error('Errore Supabase nel recupero indice moto (per categoria):', error)
    return null
  }

  // 3) fallback robusto: scansiona tutte le moto e trova lo slug
  if (!motos || motos.length === 0) {
    const scanLimit = 1000
    let offset = 0
    while (true) {
      const scanRes = await supabaseServiceRole
        .from('moto')
        .select('id, marca, modello, categoria')
        .range(offset, offset + scanLimit - 1)

      if (scanRes.error) {
        console.error('Errore Supabase nel fallback globale per slug:', scanRes.error)
        return null
      }
      const rows = scanRes.data || []
      if (rows.length === 0) break
      for (const m of rows) {
        const slug = createSlug(m.marca, m.modello)
        const normalized = normalizeSlug(slug)
        if (normalized && normalized === motoSlugNorm && m.id) {
          return m.id.toString()
        }
      }
      if (rows.length < scanLimit) break
      offset += scanLimit
    }
  }

  const idx = new Map<string, string>()
  for (const m of motos || []) {
    const slug = createSlug(m.marca, m.modello)
    if (!slug || !m.id) continue
    const normalized = normalizeSlug(slug)
    if (normalized && !idx.has(normalized)) idx.set(normalized, m.id.toString())
  }

  return idx.get(motoSlugNorm) || null
}

export default defineEventHandler(async (event) => {
  try {
    setHeader(event, 'Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    setHeader(event, 'Pragma', 'no-cache')
    setHeader(event, 'Expires', '0')
    setHeader(event, 'Surrogate-Control', 'no-store')
    const body = await readBody(event)
    const { categoria, slug, id } = body
    const geoSelezionata = ((body as any).provincia || (body as any).citta || '').toString().trim() || null
    
    let motoId = id ? normalizeId(id) : null
    
    // Se abbiamo ID, lookup diretto (senza filtro is_disponibile per non perdere moto valide)
    let motoTrovata: any = null
    if (motoId) {
      const { data, error: motoError } = await supabaseServiceRole
        .from('moto')
        .select('*')
        .eq('id', motoId)
        .single()

      if (motoError) {
        console.error(`❌ Lookup per ID ${motoId} fallito:`, motoError)
      }
      if (!motoError && data) motoTrovata = data
    }
    
    // Fallback: lookup per categoria+slug se non trovato con ID
    if (!motoTrovata && categoria && slug) {
      const idFromSlug = await getMotoIdByCategoriaESlug(categoria, slug)
      if (idFromSlug) {
        motoId = idFromSlug
        const { data, error: motoError } = await supabaseServiceRole
          .from('moto')
          .select('*')
          .eq('id', motoId)
          .single()
        if (!motoError && data) motoTrovata = data
      }
    }

    if (!motoTrovata) {
      console.error(`❌ Moto non trovata — id: ${motoId}, categoria: ${categoria}, slug: ${slug}`)
      throw createError({
        statusCode: 404,
        statusMessage: 'Moto non trovata',
        data: 'Moto non trovata con i parametri forniti'
      })
    }

    const { data: marcheRowsIdoneo } = await supabaseServiceRole.from('marche').select('marca')
    const marcheCatalogKeys = new Set<string>(
      (marcheRowsIdoneo || [])
        .map((r: { marca?: string }) => normalizeMarcaKey(r.marca))
        .filter((k: string) => !!k)
    )
    const idoneoMarcheOpts = marcheCatalogKeys.size > 0 ? { marcheCatalogKeys } : undefined

    // Recupera collegamenti moto-concessionari (senza join pesante)
    const { data: linkRows, error: linkError } = await supabaseServiceRole
      .from('moto_concessionari')
      .select('concessionario_id, prezzo_speciale, disponibile, quantita, colore, colori, km_zero, promozioni, offerte_finanziamento, foto_principale, note, moto_id, stato_consegna, test_ride')
      .eq('moto_id', motoTrovata.id.toString())

    if (linkError) {
      console.error(`Errore Supabase per collegamenti moto_concessionari (${motoTrovata.id}):`, linkError)
    }

    const linkSafe = (linkRows || []).filter(Boolean)
    const concessionarioIds = Array.from(new Set(linkSafe.map(r => r.concessionario_id).filter(Boolean))) as string[]
    const marcaScheda = String(motoTrovata.marca || '')

    const scanExtraRows = await fetchAllActiveConcessionariForMarcheScan(
      supabaseServiceRole,
      CONCESSIONARI_COLS_SCHEDA_MOTO
    )
    const tuttiIdsSedi = [
      ...new Set([
        ...concessionarioIds.map(String),
        ...scanExtraRows.map((r: any) => String(r.id))
      ])
    ]
    const sedeVenditaFlags = await fetchSedeVenditaFlagsForConcessionari(
      supabaseServiceRole,
      tuttiIdsSedi
    )

    // Recupera concessionari (solo active)
    let concessionariById = new Map<string, any>()
    if (concessionarioIds.length > 0) {
      const { data: concessionari, error: concError } = await supabaseServiceRole
        .from('concessionari')
        .select('id, nome, citta, provincia, telefono, email, via, status, ragione_sociale, cap, tipo_concessionario, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca, fonti_marca_sito, url_scheda_honda_it')
        .in('id', concessionarioIds)
        .eq('status', 'active')

      if (concError) {
        console.error('Errore Supabase nel recupero concessionari:', concError)
      } else if (concessionari) {
        concessionariById = new Map(concessionari.map((c: any) => [c.id, c]))
      }
    }

    // Rating: NON usiamo più recensioni_concessionari, solo Google Places cache
    // Le recensioni vengono ora solo da google_places_cache (rating_medio, numero_recensioni)
    const ratingByConcessionarioId = new Map<string, { sum: number; count: number }>()
    // Tabella recensioni_concessionari rimossa - usiamo solo dati Google Places

    const concessionariConRating = linkSafe
      .map((row: any) => {
        const conc = concessionariById.get(row.concessionario_id)
        if (!conc) return null
        if (
          !marcaScheda ||
          !concessionarioIdoneoVenditaMoto(String(conc.id), conc as Record<string, unknown>, marcaScheda, sedeVenditaFlags, idoneoMarcheOpts)
        ) {
          return null
        }

        // Mantieni logica precedente: non filtriamo per città qui (lo fa il frontend)
        // Rating e recensioni vengono solo da google_places_cache (non più da recensioni_concessionari)
        // I valori di default (0) verranno sovrascritti dai dati della cache Google Places se presenti
        const offertaAttiva = row.disponibile !== false && row.disponibile !== 'false' && row.disponibile !== 0
        const statoRaw = (row.stato_consegna || 'ordinabili').toString()
        return {
          concessionari: conc,
          prezzo_speciale: row.prezzo_speciale,
          disponibile: row.disponibile,
          quantita: row.quantita,
          colore: row.colore,
          colori: row.colori,
          km_zero: row.km_zero,
          offerte_finanziamento: row.offerte_finanziamento,
          tag_bonus: [],
          promozioni: row.promozioni,
          foto_principale: row.foto_principale,
          note: row.note,
          stato_consegna: offertaAttiva ? statoRaw : 'ordinabili',
          test_ride: row.test_ride === true || row.test_ride === 'true',
          rating_medio: 0, // Verrà sovrascritto da google_places_cache_legacy se presente
          numero_recensioni: 0 // Verrà sovrascritto da google_places_cache_legacy se presente
        }
      })
      .filter(Boolean) as any[]

    // Rivenditori che vendono la marca ma senza riga moto_concessionari → “su ordinazione”
    const linkedSchedaIds = new Set(
      concessionariConRating.map((c: any) => String(c.concessionari?.id)).filter(Boolean)
    )
    for (const conc of scanExtraRows) {
      const cid = String(conc.id)
      if (linkedSchedaIds.has(cid)) continue
      if (
        !marcaScheda ||
        !concessionarioIdoneoVenditaMoto(cid, conc as Record<string, unknown>, marcaScheda, sedeVenditaFlags, idoneoMarcheOpts)
      ) {
        continue
      }
      linkedSchedaIds.add(cid)
      concessionariConRating.push(buildSchedaRigaOrdinazioneSenzaMotoConcessionari(conc))
    }

    // Estrai le città uniche dai concessionari attivi
    const cittaDisponibili = [...new Set(concessionariConRating.map(c => c.concessionari?.citta).filter(Boolean))]
    
    // Recupera dati Google Places legacy dalla cache per tutti i concessionari
    // IMPORTANTE: Usa gli ID originali per la query (Supabase gestisce la normalizzazione)
    const googlePlacesConcessionarioIds = concessionariConRating.map(c => c.concessionari.id).filter(Boolean)
    let googlePlacesCache = new Map()
    
    
    if (googlePlacesConcessionarioIds.length > 0) {
      const { data: legacyCache, error: legacyCacheError } = await supabaseServiceRole
        .from('google_places_cache_legacy')
        .select('concessionario_id, nome_concessionario, rating_medio, numero_recensioni, telefono, sito_web, google_place_id, stato, citta, provincia, cap, indirizzo_completo, coordinate_lat, coordinate_lng, foto_urls, orari_apertura')
        .in('concessionario_id', googlePlacesConcessionarioIds)

      if (legacyCacheError) {
        console.error('❌ Errore query cache Google Places legacy:', {
          message: legacyCacheError.message,
          details: legacyCacheError.details,
          hint: legacyCacheError.hint,
          code: legacyCacheError.code
        })
      } else if (legacyCache && legacyCache.length > 0) {
        legacyCache.forEach(cache => {
          if (cache.foto_urls && typeof cache.foto_urls === 'string') {
            try { cache.foto_urls = JSON.parse(cache.foto_urls) } catch (e) { cache.foto_urls = [] }
          }
          if (cache.orari_apertura && typeof cache.orari_apertura === 'string') {
            try { cache.orari_apertura = JSON.parse(cache.orari_apertura) } catch (e) { cache.orari_apertura = null }
          }
          cache.ultime_5_recensioni = Array.isArray(cache.ultime_5_recensioni)
            ? cache.ultime_5_recensioni
            : safeJsonParse(cache.ultime_5_recensioni, [])

          const cacheId = cache.concessionario_id
          const normalizedCacheId = normalizeId(cacheId)
          // Salva direttamente la cache legacy (unica fonte)
          googlePlacesCache.set(normalizedCacheId, cache)
          if (normalizedCacheId !== String(cacheId)) {
            googlePlacesCache.set(String(cacheId), cache)
          }
        })
      }
    }
    
    const marcheResponse = await supabase
      .from('marche')
      .select('*')
    if (marcheResponse.error) {
      console.error('❌ Errore nel recupero marchi:', marcheResponse.error)
    }
    const marcheData = Array.isArray(marcheResponse.data) ? marcheResponse.data : []
    const marcheMap = new Map<string, any>()
    marcheData.forEach(row => {
      const key = normalizeText(row?.marca || row?.nome)
      if (key) marcheMap.set(key, row)
    })
    const motoMarcaRow = normalizeText(motoTrovata.marca) ? marcheMap.get(normalizeText(motoTrovata.marca)) : null
    const motoMarcaLogo = motoMarcaRow?.logo_marca || motoMarcaRow?.logo_url || null

    // Trasforma i dati per il frontend con mappatura completa dei campi tecnici
    const motoData = {
      id: motoTrovata.id,
      marca: motoTrovata.marca,
      logo_marca: motoMarcaLogo,
      logoMarca: motoMarcaLogo,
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
      descrizioneScheda: motoTrovata.descrizione_scheda
        ? String(motoTrovata.descrizione_scheda).trim() || null
        : null,
      immagineCopertina: normalizeImageUrl(motoTrovata.immagine_copertina),
      // Assicurati che immaginiGallery sia sempre un array valido
      immaginiGallery: normalizeImageUrls((() => {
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
      })()),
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
      provinciaSelezionata: geoSelezionata,
      cittaSelezionata: geoSelezionata, // alias legacy (UI / SEO)
      cittaDisponibili: cittaDisponibili,
      concessionari: concessionariConRating.map(c => {
        // Recupera dati Google Places dalla cache
        // IMPORTANTE: Normalizza l'ID prima di cercare nella Map
        const concessionarioId = c.concessionari.id
        const normalizedId = normalizeId(concessionarioId)
        
        // Cerca prima con ID normalizzato (chiave principale)
        let googleData = googlePlacesCache.get(normalizedId)
        
        // Se non trovato, prova con l'ID originale come stringa
        if (!googleData) {
          googleData = googlePlacesCache.get(String(concessionarioId))
        }
        
        // Se ancora non trovato, fallback: cerca in tutte le chiavi normalizzate
        if (!googleData && googlePlacesCache.size > 0) {
          for (const [key, value] of googlePlacesCache.entries()) {
            const normalizedKey = normalizeId(key)
            if (normalizedKey === normalizedId) {
              googleData = value
              break
            }
          }
        }
        
        // Usa i dati se disponibili, anche se lo stato non è 'active' (potrebbero essere dati parziali)
        // IMPORTANTE: considera hasGoogleData true se ci sono QUALSIASI dati utili, anche se stato non è 'active'
        // Se googleData esiste, significa che è stato trovato nella cache, quindi haGoogleData = true
        const heroImages = Array.isArray(googleData?.foto_urls)
          ? googleData.foto_urls.filter(Boolean)
          : []
        const testimonialsRaw = Array.isArray(googleData?.ultime_5_recensioni)
          ? googleData.ultime_5_recensioni
          : []
        const normalizedTestimonials = testimonialsRaw.map((item: any) => ({
          author:
            item?.autore || item?.nome || item?.author_name || 'Cliente soddisfatto',
          rating: Number(item?.voto ?? item?.rating ?? 5),
          content: item?.testo || item?.commento || '',
          date: item?.data || item?.date || null
        }))
        const marchiList = Array.isArray(c.concessionari.marche_ufficiali)
          ? c.concessionari.marche_ufficiali
          : []
        const marchiLoghi = marchiList
          .map((marca: string) => {
            const matched = marcheMap.get(normalizeText(marca))
            return {
              name: marca,
              logo_url: matched?.logo_marca || matched?.logo_url || null
            }
          })
          .filter((marca: any) => marca.name)
        const seoParagraphs = [
          `${c.concessionari.nome || 'Questo concessionario'} è il punto di riferimento per moto premium a ${
            googleData?.citta || c.concessionari.citta || 'Genova'
          }, con un focus su qualità, assistenza e personalizzazione.`,
          `Scegliere ${c.concessionari.nome || 'questo dealer'} significa affidarsi a professionisti del mondo Honda, Ducati, Benelli, Betamotor e Yamaha, con oltre 20 anni di esperienza nelle consegne tempestive e nel supporto post-vendita.`
        ]
        const addressLabel = (
          googleData?.indirizzo_completo ||
          `${c.concessionari.via || ''} ${c.concessionari.citta || ''}`.trim()
        ).trim()
        const sitoTabella = sitoWebFallbackDaConcessionario(c.concessionari as Record<string, unknown>)
        const contactSummary = {
          telefono: googleData?.telefono ?? c.concessionari.telefono ?? null,
          email: googleData?.email ?? c.concessionari.email ?? null,
          sito_web: googleData?.sito_web ?? sitoTabella ?? null,
          indirizzo: addressLabel || null,
          orari: googleData?.orari_apertura ?? null
        }
        const hasGoogleData = !!googleData
        
        return {
          id: c.concessionari.id,
          _id: c.concessionari.id, // Per compatibilità con il frontend
          nome: googleData?.nome_concessionario || c.concessionari.ragione_sociale || c.concessionari.nome, // Priorità: nome da Google Places, poi ragione_sociale, poi nome
          nome_concessionario: googleData?.nome_concessionario || null, // Nome da Google Places cache
          ragione_sociale: c.concessionari.ragione_sociale || null,
          tipo_concessionario: c.concessionari.tipo_concessionario || null, // ufficiale | multimarca | autorizzato | usato
          marche_ufficiali: c.concessionari.marche_ufficiali || [],
          marche_selezionate: c.concessionari.marche_selezionate || [], // marchi per cui è rivenditore selezionato (es. Honda)
          ruoli_per_marca: c.concessionari.ruoli_per_marca && typeof c.concessionari.ruoli_per_marca === 'object'
            ? c.concessionari.ruoli_per_marca
            : {},
          fonti_marca_sito: c.concessionari.fonti_marca_sito && typeof c.concessionari.fonti_marca_sito === 'object'
            ? c.concessionari.fonti_marca_sito
            : {},
          url_scheda_honda_it: c.concessionari.url_scheda_honda_it ?? null,
          marche_config: c.concessionari.marche_config ?? null,
          marche_ufficiali_loghi: (() => {
            const marcheList = Array.isArray(c.concessionari.marche_ufficiali) ? c.concessionari.marche_ufficiali : []
            return marcheList
              .map((marca: string) => {
                const matched = marcheMap.get(normalizeText(marca))
                return { marca, logo_url: matched?.logo_marca || matched?.logo_url || null }
              })
              .filter((m: any) => m.marca)
          })(),
          // IMPORTANTE: Indirizzo da Google Places cache ha SEMPRE priorità se disponibile
          // Usa solo i dati da tabella concessionari
          citta: c.concessionari.citta,
          provincia: c.concessionari.provincia,
          via: googleData?.indirizzo_completo ? googleData.indirizzo_completo.split(',')[0] : (c.concessionari.via || null),
          cap: googleData?.cap ?? c.concessionari.cap,
          // TUTTI gli altri dati da Google Places (usa i dati se disponibili, anche se stato non è 'active')
          // IMPORTANTE: passa SEMPRE i dati se presenti nella cache, anche se null o 0
          // Usa ?? per distinguere tra null/undefined (non presente) e 0 (presente ma zero)
          // Se googleData esiste, passa sempre i valori (anche se null), altrimenti passa null
          telefono: googleData?.telefono ?? c.concessionari.telefono ?? null,
          email: googleData?.email ?? c.concessionari.email ?? null,
          sito_web: googleData?.sito_web ?? sitoWebFallbackDaConcessionario(c.concessionari as Record<string, unknown>) ?? null,
          rating_medio: googleData?.rating_medio ?? null, // Passa anche se 0, solo null se non presente
          numero_recensioni: googleData?.numero_recensioni ?? 0, // Passa anche se 0
          google_place_id: googleData?.google_place_id ?? null,
          recensioni_google: hasGoogleData, // Flag per indicare se ha recensioni Google verificate
          foto_urls: googleData?.foto_urls ?? [], // Foto del profilo Google
          orari_apertura: googleData?.orari_apertura ?? null, // Orari del negozio
          indirizzo_completo: googleData?.indirizzo_completo ?? null, // Indirizzo completo da Google Places (esattamente come nella cache)
          coordinate_lat: googleData?.coordinate_lat ?? null, // Coordinate latitudine
          coordinate_lng: googleData?.coordinate_lng ?? null, // Coordinate longitudine
          stato_consegna: c.stato_consegna || 'ordinabili', // in_pronta_consegna | in_arrivo | ordinabili
          test_ride: c.test_ride === true || c.test_ride === 'true',
          hero_images: heroImages,
          testimonials: normalizedTestimonials,
          marchi_loghi: marchiLoghi,
          seo_paragraphs: seoParagraphs,
          contact_summary: contactSummary,
          hero_rating: googleData?.rating_medio ?? null,
          // Dati moto-concessionario (sempre da Supabase)
          prezzo_speciale: c.prezzo_speciale,
          disponibile: c.disponibile,
          quantita: c.quantita,
          colore: c.colore,
          colori: c.colori,
          km_zero: c.km_zero === true || c.km_zero === 'true',
          offerte_finanziamento: c.offerte_finanziamento,
          tag_bonus: [],
          promozioni: c.promozioni, // JSONB con le promozioni (form dealer)
          foto_principale: c.foto_principale,
          note: c.note,
          immagineUrl: normalizeImageUrl(c.foto_principale || null),
          permuta: false
        }
      })
    }

    // Salva in cache (senza cittaSelezionata specifica)
    return motoData
    
  } catch (error: any) {
    // Rilancia gli errori H3 (404, 403, ecc.) senza trasformarli
    if (error?.statusCode) throw error
    console.error('Errore API moto by slug:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore interno nel recupero della moto',
      data: error?.message || 'Errore di rete'
    })
  }
})
