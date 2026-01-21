import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { motoId, userId, motoData } = body

    if (!motoId || !userId || !motoData) {
      throw createError({
        statusCode: 400,
        statusMessage: 'MotoId, UserId e MotoData sono richiesti'
      })
    }

    // Usa la service role key per bypassare RLS
    const config = useRuntimeConfig()
    const supabaseUrl = config.public.supabaseUrl
    const supabaseServiceKey = config.supabaseServiceRoleKey

    if (!supabaseUrl || !supabaseServiceKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Configurazione Supabase mancante'
      })
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Prima verifica che il concessionario esista e sia attivo
    const { data: concessionario, error: dealerError } = await supabase
      .from('concessionari')
      .select('id, nome, status')
      .eq('user_id', userId)
      .single()

    if (dealerError || !concessionario) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Concessionario non trovato'
      })
    }

    // Verifica che il concessionario sia attivo
    if (concessionario.status !== 'active') {
      throw createError({
        statusCode: 403,
        statusMessage: `Concessionario non attivo. Status attuale: ${concessionario.status}. Contatta il supporto per attivare il tuo account.`
      })
    }

    // Verifica che il record moto_concessionari esista e appartenga al concessionario
    const { data: existingRecord, error: checkError } = await supabase
      .from('moto_concessionari')
      .select('*')
      .eq('moto_id', motoId)
      .eq('concessionario_id', concessionario.id)
      .single()

    if (checkError || !existingRecord) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Record moto_concessionari non trovato o non autorizzato'
      })
    }

    // Helper per parsare JSON se è una stringa
    const parseJsonField = (value: any): any => {
      if (value === null || value === undefined || value === '') return null
      if (typeof value === 'string') {
        try {
          return JSON.parse(value)
        } catch {
          return value.trim() === '' ? null : value
        }
      }
      return value
    }

    // Normalizza colori: deve essere un array
    let colori = parseJsonField(motoData.colori)
    if (!Array.isArray(colori)) {
      if (motoData.colore && typeof motoData.colore === 'string') {
        colori = [motoData.colore]
      } else if (Array.isArray(motoData.colore)) {
        colori = motoData.colore
      } else {
        colori = []
      }
    }
    colori = colori.filter((c: string) => c && c.trim() !== '')

    // Normalizza stato_consegna
    const statoConsegna = motoData.stato_consegna || 'ordinabili'
    if (!['in_pronta_consegna', 'in_arrivo', 'ordinabili'].includes(statoConsegna)) {
      console.warn('⚠️ Stato consegna non valido, uso default "ordinabili"')
    }

    // Normalizza data_arrivo (solo se stato è "in_arrivo")
    let dataArrivo = null
    if (statoConsegna === 'in_arrivo' && motoData.data_arrivo) {
      const date = new Date(motoData.data_arrivo)
      if (!isNaN(date.getTime())) {
        dataArrivo = date.toISOString().split('T')[0]
      }
    }

    // Normalizza altri campi JSONB
    const promozioni = parseJsonField(motoData.promozioni)
    const offerteFinanziamento = parseJsonField(motoData.offerte_finanziamento)
    
    let fotoGallery = parseJsonField(motoData.foto_gallery)
    if (!Array.isArray(fotoGallery)) {
      fotoGallery = []
    }
    fotoGallery = fotoGallery.filter((url: string) => url && url.trim() !== '')

    // Aggiorna il record e imposta selezionata_manualmente = true
    // (se il concessionario modifica una moto, significa che la sta gestendo manualmente)
    const updateData = {
      ...motoData,
      colore: colori.length > 0 ? colori[0] : null, // Mantenuto per compatibilità
      colori: colori, // Array di colori
      stato_consegna: statoConsegna,
      data_arrivo: dataArrivo,
      km_zero: motoData.km_zero || false,
      promozioni: promozioni && typeof promozioni === 'object' ? promozioni : null,
      offerte_finanziamento: offerteFinanziamento && typeof offerteFinanziamento === 'object' ? offerteFinanziamento : null,
      foto_gallery: fotoGallery,
      selezionata_manualmente: true
    }

    const { data, error } = await supabase
      .from('moto_concessionari')
      .update(updateData)
      .eq('moto_id', motoId)
      .eq('concessionario_id', concessionario.id)
      .select()

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore nell\'aggiornamento: ' + error.message
      })
    }

    if (!data || data.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Nessun record aggiornato'
      })
    }

    return {
      success: true,
      message: 'Moto aggiornata con successo',
      updatedRecord: data[0]
    }

  } catch (error) {
    console.error('Errore nell\'aggiornamento moto:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore interno del server: ' + error.message
    })
  }
})
