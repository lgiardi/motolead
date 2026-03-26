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
  'inclinazione_cilindri', 'inclinazione_cilindri_av', 'raffreddamento', 'immagine_copertina',
  'descrizione_scheda'
])

function parseGallery(v: unknown): string[] | null {
  if (Array.isArray(v)) return v.filter((u) => typeof u === 'string' && u.trim()).length ? v : null
  if (typeof v === 'string') {
    const arr = v.trim().split(/\n/).map((u) => u.trim()).filter(Boolean)
    return arr.length ? arr : null
  }
  return null
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = (await readBody(event)) || {}
  const updates: Record<string, unknown> = {}
  for (const key of STRING_KEYS) {
    if (body[key] === undefined) continue
    const val = body[key]
    updates[key] = val == null || val === '' ? null : String(val).trim()
  }
  for (const key of NUMERIC_KEYS) {
    if (body[key] === undefined) continue
    const val = body[key]
    updates[key] = val === '' || val == null ? null : Number(val)
  }
  if (body.immagini_gallery !== undefined) {
    updates.immagini_gallery = parseGallery(body.immagini_gallery)
  }
  if (body.is_disponibile !== undefined) updates.is_disponibile = !!body.is_disponibile
  if (body.is_promozione !== undefined) updates.is_promozione = !!body.is_promozione
  if (body.colori !== undefined) {
    const parsed = parseColoriCatalogo(body.colori)
    if (parsed !== undefined) updates.colori = parsed
  }
  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase.from('moto').update(updates).eq('id', id).select().single()
  if (error) throw createError({ statusCode: 500, statusMessage: error.message })
  return data
})
