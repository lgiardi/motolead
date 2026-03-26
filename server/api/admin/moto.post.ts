import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { parseColoriCatalogo } from '~/server/utils/parseColoriCatalogo'

const NUMERIC_KEYS = new Set([
  'cilindrata', 'prezzo', 'potenza', 'peso_a_secco', 'peso_in_ordine_di_marcia',
  'lunghezza', 'larghezza', 'altezza', 'altezza_minima_da_terra',
  'altezza_sella_da_terra_min', 'altezza_sella_da_terra_max', 'interasse',
  'capacita_serbatoio_carburante', 'capacita_riserva_carburante', 'consumo_medio_vmtc',
  'anno_inizio_produzione', 'anno_fine_produzione', 'alesaggio', 'corsa', 'cilindri'
])
const STRING_KEYS = new Set([
  'marca', 'modello', 'allestimento', 'categoria', 'alimentazione', 'trasmissione', 'frizione',
  'freno_anteriore', 'freno_posteriore', 'abs', 'ruota_anteriore', 'ruota_posteriore', 'tipo_ruote',
  'garanzia', 'optional', 'link', 'configurazione_cilindri', 'disposizione_cilindri',
  'inclinazione_cilindri', 'inclinazione_cilindri_av', 'raffreddamento', 'descrizione_scheda'
])

function parseGallery(v: unknown): string[] | null {
  if (Array.isArray(v)) return v.filter((u) => typeof u === 'string' && u.trim()).length ? v : null
  if (typeof v === 'string') {
    const arr = v.trim().split(/\n/).map((u) => u.trim()).filter(Boolean)
    return arr.length ? arr : null
  }
  return null
}

function bodyToInsert(body: Record<string, unknown>) {
  const row: Record<string, unknown> = {}
  for (const key of STRING_KEYS) {
    if (body[key] === undefined) continue
    const val = body[key]
    row[key] = val == null || val === '' ? null : String(val).trim()
  }
  for (const key of NUMERIC_KEYS) {
    if (body[key] === undefined) continue
    const val = body[key]
    row[key] = val === '' || val == null ? null : Number(val)
  }
  if (body.immagine_copertina !== undefined) {
    const v = body.immagine_copertina
    row.immagine_copertina = v == null || v === '' ? null : String(v).trim()
  }
  if (body.immagini_gallery !== undefined) {
    row.immagini_gallery = parseGallery(body.immagini_gallery)
  }
  if (body.is_disponibile !== undefined) row.is_disponibile = !!body.is_disponibile
  if (body.is_promozione !== undefined) row.is_promozione = !!body.is_promozione
  if (body.colori !== undefined) {
    const parsed = parseColoriCatalogo(body.colori)
    if (parsed !== undefined) row.colori = parsed
  }
  return row
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = (await readBody(event)) || {}
  const marca = body.marca == null ? '' : String(body.marca).trim()
  const modello = body.modello == null ? '' : String(body.modello).trim()
  if (!marca || !modello) {
    throw createError({ statusCode: 400, statusMessage: 'Marca e modello obbligatori' })
  }
  const row = bodyToInsert(body)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase.from('moto').insert(row).select().single()
  if (error) throw createError({ statusCode: 500, statusMessage: error.message })
  return data
})
