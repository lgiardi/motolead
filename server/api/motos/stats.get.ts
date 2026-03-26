import { getQuery } from 'h3'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import {
  CONCESSIONARI_COLS_LISTA_MOTO,
  concessionarioIdoneoVenditaMoto,
  fetchAllActiveConcessionariForMarcheScan,
  fetchSedeVenditaFlagsForConcessionari,
  groupConcessionariByMarcheVendita,
  normalizeMarcaKey
} from '~/server/utils/concessionariPerMarcaAttivi'
import { provinciaItalianaToSigla, siglaToNomeProvinciaItalia } from '~/utils/italianProvinciaToRegione'

/**
 * Aggregazione conteggi wizard: una sola bucket per provincia (stessi dealer se DB ha "GE" o "Genova").
 * Se non mappabile come provincia italiana, usa prefisso `c:` + lower case (es. solo città).
 */
function bucketProvinciaForStats (rawProvinciaOCitta: string): { bucketKey: string; displayName: string } | null {
  const t = String(rawProvinciaOCitta || '').trim()
  if (!t) return null
  const compact = t.replace(/\s/g, '')
  const sigla =
    provinciaItalianaToSigla(t)?.toUpperCase() ||
    (/^[A-Za-z]{2}$/.test(compact) ? compact.toUpperCase() : '')
  if (sigla && /^[A-Z]{2}$/.test(sigla)) {
    const nome = siglaToNomeProvinciaItalia(sigla)
    return { bucketKey: `p:${sigla}`, displayName: nome || t }
  }
  return { bucketKey: `c:${t.toLowerCase()}`, displayName: t }
}

/** Filtro geografico concessionari per `.or()` PostgREST (allineato a /api/motos). */
function buildConcessionariGeoOrString (likePattern: string, rawInput: string): string {
  const parts = [`citta.ilike.${likePattern}`, `provincia.ilike.${likePattern}`]
  const resolved =
    provinciaItalianaToSigla(rawInput) || rawInput.replace(/\s/g, '').toUpperCase()
  if (resolved && resolved.length === 2 && /^[A-Z]{2}$/.test(resolved)) {
    parts.push(`provincia.eq.${resolved}`)
  }
  return parts.join(',')
}

const supabaseService = getSupabaseServiceClient()

type Svc = ReturnType<typeof getSupabaseServiceClient>

/** Carica chiavi normalizzate dalla tabella `marche` (catalogo canonico). Set vuoto se tabella assente/errore. */
async function fetchMarcheCatalogKeys (svc: Svc): Promise<Set<string>> {
  const keys = new Set<string>()
  const { data, error } = await svc.from('marche').select('marca')
  if (error) {
    console.warn('[motos/stats] marche:', error.message)
    return keys
  }
  for (const row of data || []) {
    const k = normalizeMarcaKey((row as { marca?: string }).marca)
    if (k) keys.add(k)
  }
  return keys
}

/**
 * Da `moto_concessionari` + concessionario idoneo vendita marca (e opz. catalogo `marche`),
 * restituisce gli id moto che hanno almeno un link valido.
 */
async function collectMotoIdsWithValidIdoneoLink (
  svc: Svc,
  motoRows: { id: string | number; marca?: string | null }[],
  geoConcIds: Set<string> | null,
  marcheCatalogKeys: Set<string>
): Promise<Set<string>> {
  const motoById = new Map<string, { marca: string }>()
  for (const m of motoRows) {
    const id = String(m.id)
    const marca = String(m.marca || '')
    if (marcheCatalogKeys.size > 0 && !marcheCatalogKeys.has(normalizeMarcaKey(marca))) {
      continue
    }
    if (!marca.trim()) continue
    motoById.set(id, { marca })
  }
  const ids = [...motoById.keys()]
  if (ids.length === 0) return new Set()

  const linkRows: { moto_id: string; concessionario_id: string }[] = []
  const linkChunk = 100
  for (let i = 0; i < ids.length; i += linkChunk) {
    const chunk = ids.slice(i, i + linkChunk)
    const { data, error } = await svc
      .from('moto_concessionari')
      .select('moto_id, concessionario_id')
      .in('moto_id', chunk)
    if (error) {
      console.warn('[motos/stats] moto_concessionari:', error.message)
      continue
    }
    for (const r of data || []) {
      if (!r.moto_id || !r.concessionario_id) continue
      const cid = String(r.concessionario_id)
      if (geoConcIds && !geoConcIds.has(cid)) continue
      linkRows.push({ moto_id: String(r.moto_id), concessionario_id: cid })
    }
  }
  if (linkRows.length === 0) return new Set()

  const concIds = [...new Set(linkRows.map((r) => r.concessionario_id))]
  const concById = new Map<string, Record<string, unknown>>()
  const concChunk = 120
  for (let i = 0; i < concIds.length; i += concChunk) {
    const slice = concIds.slice(i, i + concChunk)
    const { data: crows } = await svc
      .from('concessionari')
      .select('id, status, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca')
      .in('id', slice)
    for (const c of crows || []) {
      concById.set(String((c as { id: string }).id), c as Record<string, unknown>)
    }
  }

  const sedeFlags = await fetchSedeVenditaFlagsForConcessionari(svc, concIds)
  const idoneoOpts = marcheCatalogKeys.size > 0 ? { marcheCatalogKeys } : undefined
  const valid = new Set<string>()
  for (const row of linkRows) {
    const conc = concById.get(row.concessionario_id)
    if (!conc) continue
    const st = (conc as { status?: string }).status
    if (st !== 'active' && st !== 'pending') continue
    const moto = motoById.get(row.moto_id)
    if (!moto?.marca) continue
    if (
      !concessionarioIdoneoVenditaMoto(
        row.concessionario_id,
        conc,
        moto.marca,
        sedeFlags,
        idoneoOpts
      )
    ) {
      continue
    }
    valid.add(row.moto_id)
  }
  return valid
}

/**
 * Link già noti (es. filtro geografico per concessionario): stessa idoneità, senza seconda query link su moto.
 */
function collectMotoIdsFromPrefetchedLinks (
  linkRows: { moto_id: string; concessionario_id: string }[],
  motoById: Map<string, { marca: string }>,
  concById: Map<string, Record<string, unknown>>,
  sedeFlags: Awaited<ReturnType<typeof fetchSedeVenditaFlagsForConcessionari>>,
  marcheCatalogKeys: Set<string>
): Set<string> {
  const idoneoOpts = marcheCatalogKeys.size > 0 ? { marcheCatalogKeys } : undefined
  const valid = new Set<string>()
  for (const row of linkRows) {
    const conc = concById.get(row.concessionario_id)
    if (!conc) continue
    const st = (conc as { status?: string }).status
    if (st !== 'active' && st !== 'pending') continue
    const moto = motoById.get(row.moto_id)
    if (!moto?.marca) continue
    if (
      !concessionarioIdoneoVenditaMoto(
        row.concessionario_id,
        conc,
        moto.marca,
        sedeFlags,
        idoneoOpts
      )
    ) {
      continue
    }
    valid.add(row.moto_id)
  }
  return valid
}

/**
 * Come /api/motos: se non c’è nessun link moto_concessionari idoneo ma esistono concessionari attivi
 * che vendono la marca (card “su ordinazione”), la moto resta nel catalogo statistiche.
 */
async function expandMotoIdsWithOrdinazioneMarca (
  svc: Svc,
  candidati: { id: string | number; marca?: string | null }[],
  validLinkIds: Set<string>,
  marcheCatalogKeys: Set<string>,
  geoAllowedConcIds: Set<string> | null
): Promise<Set<string>> {
  const extended = new Set(validLinkIds)
  const idsMissing = candidati.filter((m) => !validLinkIds.has(String(m.id)))
  if (idsMissing.length === 0) return extended

  const marcheUniche = [
    ...new Set(candidati.map((m) => String(m.marca || '').trim()).filter(Boolean))
  ]
  if (marcheUniche.length === 0) return extended

  const scanRows = await fetchAllActiveConcessionariForMarcheScan(svc, CONCESSIONARI_COLS_LISTA_MOTO)
  const scanIds = [...new Set(scanRows.map((r: { id: unknown }) => String(r.id)))]
  const sedeFlags = await fetchSedeVenditaFlagsForConcessionari(svc, scanIds)
  const idoneoOpts = marcheCatalogKeys.size > 0 ? { marcheCatalogKeys } : undefined
  const extraByMarca = groupConcessionariByMarcheVendita(
    scanRows,
    marcheUniche,
    geoAllowedConcIds,
    sedeFlags,
    idoneoOpts
  )

  for (const m of candidati) {
    const id = String(m.id)
    if (extended.has(id)) continue
    const ma = String(m.marca || '').trim()
    if (!ma) continue
    if ((extraByMarca.get(ma) || []).length > 0) extended.add(id)
  }
  return extended
}

/** Conteggio province (unici concessionari per bucket) da link + idoneità, sottoinsieme moto filtrato per dimensioni. */
async function computeProvincieDealerCountsFromLinks (
  svc: Svc,
  motoCandidates: { id: string | number; marca?: string | null; categoria?: string; modello?: string; cilindrata?: string | number | null }[],
  dimensionFilters: { categoria: string; marca: string; cilindrata: string },
  normalizeCilindrata: (cilindrata: any, modello: any) => number | null,
  marcheCatalogKeys: Set<string>
): Promise<Record<string, number>> {
  const filtroCc = dimensionFilters.cilindrata ? parseInt(dimensionFilters.cilindrata, 10) : null
  const ids = motoCandidates
    .filter((m: any) => {
      if (dimensionFilters.categoria && m.categoria !== dimensionFilters.categoria) return false
      if (dimensionFilters.marca && m.marca !== dimensionFilters.marca) return false
      if (filtroCc != null && Number.isFinite(filtroCc)) {
        const n = normalizeCilindrata(m.cilindrata, m.modello)
        if (n !== filtroCc) return false
      }
      return true
    })
    .map((m: any) => String(m.id))
    .filter(Boolean)

  const out: Record<string, number> = {}
  if (ids.length === 0) return out

  const motoById = new Map<string, any>(motoCandidates.map((m: any) => [String(m.id), m]))
  const linkRows: { moto_id: string; concessionario_id: string }[] = []
  const linkChunk = 100
  for (let i = 0; i < ids.length; i += linkChunk) {
    const chunk = ids.slice(i, i + linkChunk)
    const { data: ldata, error: lerr } = await svc
      .from('moto_concessionari')
      .select('moto_id, concessionario_id')
      .in('moto_id', chunk)
    if (lerr) {
      console.warn('[motos/stats] moto_concessionari (province):', lerr.message)
    } else if (ldata?.length) {
      for (const r of ldata) {
        if (r.moto_id && r.concessionario_id) {
          linkRows.push({ moto_id: String(r.moto_id), concessionario_id: String(r.concessionario_id) })
        }
      }
    }
  }

  const concIdsFromLinks = [...new Set(linkRows.map((r) => r.concessionario_id))]
  const concById = new Map<string, Record<string, unknown>>()
  if (concIdsFromLinks.length > 0) {
    const concChunk = 120
    for (let i = 0; i < concIdsFromLinks.length; i += concChunk) {
      const slice = concIdsFromLinks.slice(i, i + concChunk)
      const { data: crows } = await svc
        .from('concessionari')
        .select('id, provincia, citta, status, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca')
        .in('id', slice)
      for (const c of crows || []) concById.set(String((c as { id: string }).id), c as Record<string, unknown>)
    }
  }

  const sedeFlagsLinks =
    concIdsFromLinks.length > 0
      ? await fetchSedeVenditaFlagsForConcessionari(svc, concIdsFromLinks)
      : { haAlmenoUnaSede: new Set<string>(), venditaAbilitata: new Set<string>() }

  const idoneoOpts = marcheCatalogKeys.size > 0 ? { marcheCatalogKeys } : undefined
  const dealerIdsByBucket = new Map<string, Set<string>>()
  const bucketToDisplay = new Map<string, string>()

  for (const row of linkRows) {
    const conc = concById.get(row.concessionario_id)
    if (!conc) continue
    if ((conc as { status?: string }).status !== 'active' && (conc as { status?: string }).status !== 'pending') {
      continue
    }
    const moto = motoById.get(row.moto_id)
    const marcaM = moto?.marca ? String(moto.marca) : ''
    if (!marcaM) continue
    if (
      !concessionarioIdoneoVenditaMoto(
        String((conc as { id: string }).id),
        conc,
        marcaM,
        sedeFlagsLinks,
        idoneoOpts
      )
    ) {
      continue
    }
    const rawLabel =
      String((conc as { provincia?: string }).provincia || '').trim() ||
      String((conc as { citta?: string }).citta || '').trim()
    const buck = bucketProvinciaForStats(rawLabel)
    if (!buck) continue
    if (!dealerIdsByBucket.has(buck.bucketKey)) {
      dealerIdsByBucket.set(buck.bucketKey, new Set())
      bucketToDisplay.set(buck.bucketKey, buck.displayName)
    }
    dealerIdsByBucket.get(buck.bucketKey)!.add(String((conc as { id: string }).id))
  }

  /** Province anche dai dealer “su ordinazione” (allineato a /api/motos quando mancano link idonei). */
  const marcheNelFiltro = [
    ...new Set(
      ids
        .map((mid) => {
          const m = motoById.get(mid)
          return m?.marca ? String(m.marca).trim() : ''
        })
        .filter(Boolean)
    )
  ]
  if (marcheNelFiltro.length > 0) {
    const scanRows = await fetchAllActiveConcessionariForMarcheScan(svc, CONCESSIONARI_COLS_LISTA_MOTO)
    const scanIds = [...new Set(scanRows.map((r: { id: unknown }) => String(r.id)))]
    const sedeScan = await fetchSedeVenditaFlagsForConcessionari(svc, scanIds)
    const extraByMarca = groupConcessionariByMarcheVendita(
      scanRows,
      marcheNelFiltro,
      null,
      sedeScan,
      idoneoOpts
    )
    for (const ma of marcheNelFiltro) {
      for (const conc of extraByMarca.get(ma) || []) {
        const rec = conc as Record<string, unknown>
        const rawLabel =
          String((rec as { provincia?: string }).provincia || '').trim() ||
          String((rec as { citta?: string }).citta || '').trim()
        const buck = bucketProvinciaForStats(rawLabel)
        if (!buck) continue
        const cid = String((rec as { id: string }).id)
        if (!cid) continue
        if (!dealerIdsByBucket.has(buck.bucketKey)) {
          dealerIdsByBucket.set(buck.bucketKey, new Set())
          bucketToDisplay.set(buck.bucketKey, buck.displayName)
        }
        dealerIdsByBucket.get(buck.bucketKey)!.add(cid)
      }
    }
  }

  dealerIdsByBucket.forEach((set, bkey) => {
    const label = bucketToDisplay.get(bkey) || bkey
    if (label.trim()) out[label] = set.size
  })
  return out
}

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const filters = {
      categoria: (query.categoria as string) || '',
      cilindrata: (query.cilindrata as string) || '',
      marca: (query.marca as string) || '',
      modello: (query.modello as string) || '',
      allestimento: (query.allestimento as string) || '',
      provincia: ((query.provincia as string) || (query.citta as string) || '').toString().trim()
    }

    const normalizeLocationKey = (value: any) => (value || '').toString().trim().toLowerCase()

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

    const hasProvinciaFilter = !!filters.provincia
    const marcheCatalogKeys = await fetchMarcheCatalogKeys(supabaseService)

    let motos: any[] = []

    if (hasProvinciaFilter) {
      const locFiltro = filters.provincia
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
        return {
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          provincie: []
        }
      }

      const cityConcIds = concForCity.map(c => String(c.id))
      const geoSet = new Set(cityConcIds)
      const allLinkRows: { moto_id: string; concessionario_id: string }[] = []
      const concChunkSize = 100
      for (let i = 0; i < cityConcIds.length; i += concChunkSize) {
        const chunk = cityConcIds.slice(i, i + concChunkSize)
        const { data: linkData, error: linkError } = await supabaseService
          .from('moto_concessionari')
          .select('moto_id, concessionario_id')
          .in('concessionario_id', chunk)
        if (linkError) {
          throw createError({
            statusCode: 500,
            statusMessage: 'Errore del server durante il recupero collegamenti moto-concessionari.',
            data: linkError.message
          })
        }
        if (linkData?.length) {
          for (const l of linkData) {
            if (l.moto_id && l.concessionario_id) {
              allLinkRows.push({ moto_id: String(l.moto_id), concessionario_id: String(l.concessionario_id) })
            }
          }
        }
      }

      const motoIdSet = new Set(allLinkRows.map((r) => r.moto_id))
      const motoIdList = [...motoIdSet]
      if (motoIdList.length === 0) {
        return {
          categorie: [],
          cilindrate: [],
          marche: [],
          modelli: [],
          allestimenti: [],
          provincie: []
        }
      }

      const idsChunkSize = 75
      const loaded: any[] = []
      for (let i = 0; i < motoIdList.length; i += idsChunkSize) {
        const chunk = motoIdList.slice(i, i + idsChunkSize)
        const { data: motoChunk, error: motoChunkError } = await supabaseService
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
        if (motoChunk?.length) loaded.push(...motoChunk)
      }

      const motoMetaById = new Map<string, { marca: string }>()
      for (const m of loaded) {
        const marca = String(m.marca || '')
        if (marcheCatalogKeys.size > 0 && !marcheCatalogKeys.has(normalizeMarcaKey(marca))) continue
        if (!marca.trim()) continue
        motoMetaById.set(String(m.id), { marca })
      }

      const concIdsFromLinks = [...new Set(allLinkRows.map((r) => r.concessionario_id))]
      const concById = new Map<string, Record<string, unknown>>()
      for (let i = 0; i < concIdsFromLinks.length; i += 120) {
        const slice = concIdsFromLinks.slice(i, i + 120)
        const { data: crows } = await supabaseService
          .from('concessionari')
          .select('id, status, marche_ufficiali, marche_selezionate, marche_config, ruoli_per_marca')
          .in('id', slice)
        for (const c of crows || []) concById.set(String((c as { id: string }).id), c as Record<string, unknown>)
      }
      const sedeFlagsGeo = await fetchSedeVenditaFlagsForConcessionari(supabaseService, concIdsFromLinks)
      const validMotoIds = collectMotoIdsFromPrefetchedLinks(
        allLinkRows,
        motoMetaById,
        concById,
        sedeFlagsGeo,
        marcheCatalogKeys
      )
      const extendedGeo = await expandMotoIdsWithOrdinazioneMarca(
        supabaseService,
        loaded,
        validMotoIds,
        marcheCatalogKeys,
        geoSet
      )
      motos = loaded.filter((m) => extendedGeo.has(String(m.id)))
    } else {
      const supabaseLimit = 1000
      let currentOffset = 0
      let hasMore = true
      while (hasMore) {
        const chunkQuery = supabaseService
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

      const validIds = await collectMotoIdsWithValidIdoneoLink(
        supabaseService,
        motos,
        null,
        marcheCatalogKeys
      )
      const extendedIds = await expandMotoIdsWithOrdinazioneMarca(
        supabaseService,
        motos,
        validIds,
        marcheCatalogKeys,
        null
      )
      motos = motos.filter((m) => extendedIds.has(String(m.id)))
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

    const categories: Record<string, number> = {}
    const cilindrate: Record<string, number> = {}
    const marche: Record<string, number> = {}
    const modelli: Record<string, number> = {}
    const allestimenti: Record<string, number> = {}
    let provincie: Record<string, number> = {}

    const geoLabelByKey = new Map<string, string>()
    const geoByMotoId = new Map<string, Set<string>>()

    if (hasProvinciaFilter) {
      const geoKey = normalizeLocationKey(filters.provincia)
      const geoLabel = filters.provincia
      geoLabelByKey.set(geoKey, geoLabel)
      motos.forEach((moto) => {
        const motoId = moto.id?.toString()
        if (!motoId) return
        geoByMotoId.set(motoId, new Set([geoKey]))
      })
    }

    const filtroCilindrata = filters.cilindrata ? parseInt(filters.cilindrata) : null
    const filtroProvinciaKey = filters.provincia ? normalizeLocationKey(filters.provincia) : ''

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

    motos.forEach((moto) => {
      const motoId = moto.id?.toString()
      const geoSet = motoId ? geoByMotoId.get(motoId) : null
      const ccNorm = normalizeCilindrata(moto.cilindrata, moto.modello)

      const matchesCategoria = matchesFilters(moto, geoSet, ccNorm, 'categoria')
      const matchesMarca = matchesFilters(moto, geoSet, ccNorm, 'marca')
      const matchesModello = matchesFilters(moto, geoSet, ccNorm, 'modello')
      const matchesAllestimento = matchesFilters(moto, geoSet, ccNorm, 'allestimento')
      const matchesCilindrata = matchesFilters(moto, geoSet, ccNorm, 'cilindrata')
      const matchesProvincia = matchesFilters(moto, geoSet, ccNorm, 'provincia')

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
        cilindrate[String(ccNorm)] = (cilindrate[String(ccNorm)] || 0) + 1
      }
      if (matchesProvincia && geoSet && geoSet.size > 0) {
        geoSet.forEach((gKey) => {
          const label = geoLabelByKey.get(gKey) || gKey
          if (label.trim()) provincie[label] = (provincie[label] || 0) + 1
        })
      }
    })

    if (Object.keys(provincie).length === 0 && geoLabelByKey.size > 0) {
      geoLabelByKey.forEach((label) => {
        if (label.trim()) provincie[label] = 0
      })
    }

    /** Province (wizard step 4): solo da moto_concessionari + idoneo vendita — mai da scan globale concessionari. */
    if (!hasProvinciaFilter) {
      provincie = await computeProvincieDealerCountsFromLinks(
        supabaseService,
        motos,
        {
          categoria: filters.categoria,
          marca: filters.marca,
          cilindrata: filters.cilindrata
        },
        normalizeCilindrata,
        marcheCatalogKeys
      )
    }

    if (hasProvinciaFilter && geoLabelByKey.size > 0) {
      geoLabelByKey.forEach((label) => {
        if (!label.trim()) return
        if (provincie[label] == null) provincie[label] = 0
      })
    }

    const { data: catRows, error: catFetchErr } = await supabaseService
      .from('categorie_moto')
      .select('nome, ordine')
      .eq('attivo', true)
      .order('ordine', { ascending: true })
      .order('nome', { ascending: true })

    let categorieResponse: { name: string; count: number }[] = []
    const tableMissing = catFetchErr && (catFetchErr as { code?: string }).code === '42P01'
    if (!catFetchErr || tableMissing) {
      const rows = tableMissing ? [] : (catRows || [])
      if (rows.length > 0) {
        const inDb = new Set<string>()
        for (const r of rows) {
          const name = ((r as { nome?: string }).nome || '').toString().trim()
          if (!name) continue
          inDb.add(name)
          categorieResponse.push({ name, count: categories[name] || 0 })
        }
        const orphans = Object.entries(categories)
          .filter(([n]) => !inDb.has(n))
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => a.name.localeCompare(b.name, 'it'))
        categorieResponse = [...categorieResponse, ...orphans]
      } else {
        categorieResponse = Object.entries(categories)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => a.name.localeCompare(b.name, 'it'))
      }
    } else {
      console.warn('[motos/stats] categorie_moto:', catFetchErr.message)
      categorieResponse = Object.entries(categories)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name, 'it'))
    }

    const provincieSanitized = Object.entries(provincie)
      .map(([name, count]) => {
        const trimmed = (name || '').toString().trim()
        const nomeDaSigla =
          trimmed.length === 2 && /^[A-Za-z]{2}$/.test(trimmed)
            ? siglaToNomeProvinciaItalia(trimmed.toUpperCase())
            : null
        const label = (nomeDaSigla || trimmed || 'Provincia').trim() || 'Provincia'
        return { name, count, label }
      })
      .filter((p) => p.label.length > 0)
      .sort((a, b) => a.label.localeCompare(b.label, 'it'))

    return {
      categorie: categorieResponse,
      cilindrate: Object.entries(cilindrate)
        .map(([value, count]) => ({ value: parseInt(value, 10), count }))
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
      provincie: provincieSanitized
    }
  } catch (error: any) {
    console.error('Errore API statistiche motos:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore sconosciuto.',
      data: error.data || error.message
    })
  }
})
