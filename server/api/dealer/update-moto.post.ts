import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { assertSedeBelongsToUser, listSediForUser } from '~/server/utils/assertSedeDealer'
import { loadDealerPlanContext } from '~/server/utils/loadDealerPlanContext'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { motoId, userId, motoData, motoConcessionariRecordId } = body

    if (!userId || !motoData) {
      throw createError({
        statusCode: 400,
        statusMessage: 'UserId e MotoData sono richiesti'
      })
    }
    if (!motoConcessionariRecordId && !motoId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'MotoId o motoConcessionariRecordId è richiesto'
      })
    }

    const supabase = getSupabaseServiceClient()

    const planCtx = await loadDealerPlanContext(supabase, userId)
    if (planCtx.suspended) {
      throw createError({ statusCode: 403, statusMessage: 'Account sospeso.' })
    }
    if (!planCtx.planActive) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Abbonamento non attivo. Attiva un piano per modificare le moto.',
      })
    }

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

    let existingRecord: Record<string, unknown> | null = null

    if (motoConcessionariRecordId) {
      const { data: row, error: checkError } = await supabase
        .from('moto_concessionari')
        .select('*')
        .eq('id', motoConcessionariRecordId)
        .eq('concessionario_id', concessionario.id)
        .maybeSingle()
      if (checkError || !row) {
        throw createError({
          statusCode: 404,
          statusMessage: 'Record moto_concessionari non trovato o non autorizzato'
        })
      }
      existingRecord = row as Record<string, unknown>
    } else {
      const { data: rows, error: checkError } = await supabase
        .from('moto_concessionari')
        .select('*')
        .eq('moto_id', motoId)
        .eq('concessionario_id', concessionario.id)
      if (checkError) {
        throw createError({
          statusCode: 404,
          statusMessage: 'Record moto_concessionari non trovato'
        })
      }
      if (!rows?.length) {
        throw createError({
          statusCode: 404,
          statusMessage: 'Record moto_concessionari non trovato o non autorizzato'
        })
      }
      if (rows.length > 1) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Più offerte per la stessa moto: apri la modifica dalla lista gestione moto.'
        })
      }
      existingRecord = rows[0] as Record<string, unknown>
    }

    const recordId = existingRecord.id as string

    // Sede (opzionale in update): valida se inviata
    let sedeIdUpdate: string | null | undefined
    if (Object.prototype.hasOwnProperty.call(motoData, 'concessionario_sede_id')) {
      const raw = motoData.concessionario_sede_id
      if (raw === null || raw === '') {
        sedeIdUpdate = null
      } else if (typeof raw === 'string') {
        await assertSedeBelongsToUser(supabase, userId, raw)
        sedeIdUpdate = raw
      }
    } else {
      const sedi = await listSediForUser(supabase, userId)
      if (sedi.length === 1) {
        sedeIdUpdate = sedi[0]!.id
      }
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
    const testRide = motoData.test_ride === true || motoData.test_ride === 'true'
    const updateData: Record<string, unknown> = {
      prezzo_speciale: motoData.prezzo_speciale,
      quantita: motoData.quantita,
      colore: colori.length > 0 ? colori[0] : null, // Mantenuto per compatibilità
      colori: colori, // Array di colori
      stato_consegna: statoConsegna,
      data_arrivo: dataArrivo,
      km_zero: motoData.km_zero || false,
      test_ride: testRide,
      promozioni: promozioni && typeof promozioni === 'object' ? promozioni : null,
      offerte_finanziamento: offerteFinanziamento && typeof offerteFinanziamento === 'object' ? offerteFinanziamento : null,
      foto_principale: motoData.foto_principale ?? null,
      foto_gallery: fotoGallery,
      note: motoData.note ?? null,
      tasso_interesse: motoData.tasso_interesse ?? null,
      durata_mesi: motoData.durata_mesi ?? null,
      anticipo_percentuale: motoData.anticipo_percentuale ?? null,
      selezionata_manualmente: true,
    }
    if (sedeIdUpdate !== undefined) {
      updateData.concessionario_sede_id = sedeIdUpdate
    }

    const { data, error } = await supabase
      .from('moto_concessionari')
      .update(updateData)
      .eq('id', recordId)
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
