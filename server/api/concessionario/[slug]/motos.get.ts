import { createClient } from '@supabase/supabase-js'
import { getConcessionarioIdFromSlugOrId } from '../../../utils/concessionarioSlug'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabase = createClient(supabaseUrl, supabaseAnonKey)
// Client con SERVICE_ROLE_KEY per bypassare RLS su moto_concessionari e moto
const supabaseService = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

export default defineEventHandler(async (event) => {
  try {
    const slugOrId = getRouterParam(event, 'slug')

    if (!slugOrId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug o ID concessionario richiesto.'
      })
    }

    // Ottieni l'ID del concessionario dallo slug o ID
    console.log(`🔍 [motos.get.ts] Ricerca concessionario con slug/ID: ${slugOrId}`)
    const concessionarioId = await getConcessionarioIdFromSlugOrId(supabase, slugOrId)

    if (!concessionarioId) {
      console.error(`❌ [motos.get.ts] Concessionario non trovato per slug/ID: ${slugOrId}`)
      throw createError({
        statusCode: 404,
        statusMessage: 'Concessionario non trovato.'
      })
    }

    // Valida che concessionarioId sia un UUID valido
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(concessionarioId)) {
      console.error(`❌ [motos.get.ts] concessionarioId non è un UUID valido: ${concessionarioId} (tipo: ${typeof concessionarioId})`)
      throw createError({
        statusCode: 400,
        statusMessage: 'ID concessionario non valido.'
      })
    }

    console.log(`✅ [motos.get.ts] Concessionario ID trovato: ${concessionarioId} (tipo: ${typeof concessionarioId})`)

    // Recupera tutte le moto associate a questo concessionario
    // Usa supabaseService per bypassare RLS
    console.log(`🔍 [motos.get.ts] Query moto_concessionari per concessionario_id: ${concessionarioId}`)
    
    // Prova prima con colori, se fallisce prova senza
    let motoConcessionari: any[] = []
    let motoConcessionariError: any = null
    let hasColoriColumn = true
    
    const { data: motoConcessionariWithColori, error: errorWithColori } = await supabaseService
      .from('moto_concessionari')
      .select(`
        moto_id,
        prezzo_speciale,
        disponibile,
        quantita,
        colore,
        colori,
        promozioni,
        foto_principale,
        foto_gallery,
        note
      `)
      .eq('concessionario_id', concessionarioId)
      .eq('disponibile', true)

    // Se l'errore è dovuto alla colonna colori non esistente, riprova senza
    if (errorWithColori && (errorWithColori.code === '42703' || errorWithColori.message?.includes('colori') || errorWithColori.message?.includes('column'))) {
      console.warn('⚠️ [motos.get.ts] Colonna colori non trovata, riprovo senza colori')
      hasColoriColumn = false
      const { data: motoConcessionariWithoutColori, error: errorWithoutColori } = await supabaseService
        .from('moto_concessionari')
        .select(`
          moto_id,
          prezzo_speciale,
          disponibile,
          quantita,
          colore,
          promozioni,
          foto_principale,
          foto_gallery,
          note
        `)
        .eq('concessionario_id', concessionarioId)
        .eq('disponibile', true)
      
      motoConcessionari = motoConcessionariWithoutColori || []
      motoConcessionariError = errorWithoutColori
    } else {
      motoConcessionari = motoConcessionariWithColori || []
      motoConcessionariError = errorWithColori
    }

    if (motoConcessionariError) {
      console.error('❌ [motos.get.ts] Errore recupero moto_concessionari:', {
        code: motoConcessionariError.code,
        message: motoConcessionariError.message,
        details: motoConcessionariError.details,
        hint: motoConcessionariError.hint,
        error: motoConcessionariError
      })
      throw createError({
        statusCode: 500,
        statusMessage: `Errore nel recupero delle moto: ${motoConcessionariError.message || 'Errore sconosciuto'}`
      })
    }

    console.log(`✅ [motos.get.ts] Trovate ${motoConcessionari?.length || 0} moto_concessionari`)

    if (!motoConcessionari || motoConcessionari.length === 0) {
      return []
    }

    // Recupera i dettagli delle moto
    // IMPORTANTE: Filtra i valori null/undefined per evitare errori UUID
    const motoIds = motoConcessionari
      .map(mc => mc.moto_id)
      .filter((id): id is string => id !== null && id !== undefined && id !== 'null' && String(id).trim() !== '')
    
    console.log(`🔍 [motos.get.ts] Moto IDs estratti: ${motoIds.length} (primi 5: ${motoIds.slice(0, 5).join(', ')})`)
    
    // Se non ci sono ID validi, restituisci array vuoto
    if (motoIds.length === 0) {
      console.log(`⚠️ [motos.get.ts] Nessun moto_id valido trovato, restituisco array vuoto`)
      return []
    }
    
    // Usa supabaseService per bypassare RLS
    // IMPORTANTE: Seleziona solo i campi necessari per evitare HeadersOverflowError
    console.log(`🔍 [motos.get.ts] Query moto per ${motoIds.length} IDs`)
    const { data: motos, error: motosError } = await supabaseService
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
        is_promozione,
        peso_a_secco,
        potenza,
        alimentazione,
        trasmissione,
        frizione,
        lunghezza,
        larghezza,
        altezza,
        freno_anteriore,
        freno_posteriore,
        abs,
        ruota_anteriore,
        ruota_posteriore,
        tipo_ruote,
        capacita_serbatoio_carburante,
        consumo_medio_vmtc
      `)
      .in('id', motoIds)
      .eq('is_disponibile', true)

    if (motosError) {
      console.error('❌ [motos.get.ts] Errore recupero moto:', {
        code: motosError.code,
        message: motosError.message,
        details: motosError.details,
        hint: motosError.hint,
        error: motosError
      })
      throw createError({
        statusCode: 500,
        statusMessage: `Errore nel recupero delle moto: ${motosError.message || 'Errore sconosciuto'}`
      })
    }

    console.log(`✅ [motos.get.ts] Trovate ${motos?.length || 0} moto disponibili`)

    if (!motos || motos.length === 0) {
      return []
    }

    // Helper per parsare colori (può essere array, stringa JSON, o null)
    const parseColori = (colori: any): string[] => {
      if (!colori) return []
      if (Array.isArray(colori)) return colori.filter(c => c && c.trim() !== '')
      if (typeof colori === 'string') {
        try {
          const parsed = JSON.parse(colori)
          return Array.isArray(parsed) ? parsed.filter((c: string) => c && c.trim() !== '') : []
        } catch {
          return []
        }
      }
      return []
    }

    // Crea una mappa per accesso rapido
    const motosMap = new Map(motos.map(m => [m.id.toString(), m]))

    // Trasforma i dati per il frontend (formato compatibile con la home)
    const motosFormatted = motoConcessionari
      .map(mc => {
        const moto = motosMap.get(mc.moto_id)
        if (!moto) return null

        // Gestisci colori
        const coloriArray = hasColoriColumn ? parseColori(mc.colori) : []
        const colorePrimario = mc.colore || (coloriArray.length > 0 ? coloriArray[0] : null) || null
        const coloriFinali = coloriArray.length > 0 ? coloriArray : (mc.colore ? [mc.colore] : [])

        return {
          _id: moto.id,
          id: moto.id,
          marca: moto.marca,
          modello: moto.modello,
          allestimento: moto.allestimento,
          categoria: moto.categoria,
          cilindrata: moto.cilindrata,
          prezzo: mc.prezzo_speciale || moto.prezzo,
          immagineUrl: mc.foto_principale || moto.immagine_copertina,
          immaginiGallery: Array.isArray(mc.foto_gallery) ? mc.foto_gallery : (moto.immagini_gallery || []),
          isDisponibile: moto.is_disponibile,
          isPromozione: moto.is_promozione,
          pesoASecco: moto.peso_a_secco,
          potenza: moto.potenza,
          alimentazione: moto.alimentazione,
          trasmissione: moto.trasmissione,
          frizione: moto.frizione,
          lunghezza: moto.lunghezza,
          larghezza: moto.larghezza,
          altezza: moto.altezza,
          frenoAnteriore: moto.freno_anteriore,
          frenoPosteriore: moto.freno_posteriore,
          abs: moto.abs,
          ruotaAnteriore: moto.ruota_anteriore,
          ruotaPosteriore: moto.ruota_posteriore,
          tipoRuote: moto.tipo_ruote,
          capacitaSerbatoio: moto.capacita_serbatoio_carburante,
          consumo: moto.consumo_medio_vmtc,
          colore: colorePrimario,
          colori: coloriFinali,
          // Dati specifici del concessionario per questa moto
          prezzo_speciale: mc.prezzo_speciale,
          quantita: mc.quantita,
          promozioni: mc.promozioni,
          note: mc.note,
          // Concessionario (solo questo)
          concessionari: [{
            id: concessionarioId,
            _id: concessionarioId,
            nome: '', // Verrà popolato dalla pagina principale
            citta: '', // Verrà popolato dalla pagina principale
            provincia: '' // Verrà popolato dalla pagina principale
          }]
        }
      })
      .filter(Boolean) // Rimuovi null

    console.log(`✅ [motos.get.ts] Restituisco ${motosFormatted.length} moto formattate`)
    return motosFormatted
  } catch (error: any) {
    console.error('❌ [motos.get.ts] Errore API moto concessionario:', {
      statusCode: error.statusCode,
      statusMessage: error.statusMessage,
      message: error.message,
      stack: error.stack,
      error: error
    })
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel recupero delle moto.'
    })
  }
})









