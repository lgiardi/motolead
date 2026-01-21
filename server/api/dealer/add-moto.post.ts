import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

export default defineEventHandler(async (event) => {
  try {
    console.log('🚀 API add-moto chiamata')
    const body = await readBody(event)
    console.log('📝 Body ricevuto:', body)
    
    const { user_id, motoData } = body

    if (!user_id || !motoData) {
      console.log('❌ Missing user_id or motoData')
      return { success: false, error: 'Missing user_id or motoData' }
    }

    console.log('✅ Adding moto for user:', user_id)
    console.log('✅ Moto data:', motoData)

    // Prima controlla se l'utente esiste nella tabella concessionari
    let dealerId = null
    const { data: dealerCheck, error: dealerError } = await supabaseAdmin
      .from('concessionari')
      .select('id, nome, status')
      .eq('user_id', user_id)
      .single()

    if (dealerError && dealerError.code === 'PGRST116') {
      console.log('User not found in concessionari table')
      return { 
        success: false, 
        error: 'Concessionario non trovato. Contatta il supporto per attivare il tuo account.' 
      }
    } else if (dealerError) {
      console.error('Error loading dealer:', dealerError)
      return { success: false, error: 'Errore nel caricamento del concessionario' }
    }

    if (!dealerCheck) {
      return { success: false, error: 'Concessionario non trovato' }
    }

    // Verifica che il concessionario sia attivo
    if (dealerCheck.status !== 'active') {
      console.log(`❌ Concessionario ${dealerCheck.nome} non attivo. Status: ${dealerCheck.status}`)
      return { 
        success: false, 
        error: `Concessionario non attivo. Status attuale: ${dealerCheck.status}. Contatta il supporto per attivare il tuo account.` 
      }
    }

    dealerId = dealerCheck.id
    console.log('✅ Concessionario attivo trovato:', dealerCheck.nome)

    // Validazione campi obbligatori
    if (!motoData.moto_id) {
      console.error('❌ moto_id mancante')
      return { success: false, error: 'ID moto mancante' }
    }

    // Verifica che la moto esista nel database
    const { data: motoCheck, error: motoError } = await supabaseAdmin
      .from('moto')
      .select('id, marca, modello')
      .eq('id', motoData.moto_id)
      .single()

    if (motoError || !motoCheck) {
      console.error('❌ Moto non trovata nel database:', motoError)
      return { 
        success: false, 
        error: `Moto non trovata nel catalogo. ID: ${motoData.moto_id}` 
      }
    }

    console.log('✅ Moto trovata nel catalogo:', motoCheck.marca, motoCheck.modello)

    // Helper per parsare JSON se è una stringa (fallback per compatibilità)
    const parseJsonField = (value: any): any => {
      if (value === null || value === undefined || value === '') return null
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value)
          return parsed
        } catch {
          // Se non è JSON valido, potrebbe essere una stringa vuota o altro
          return value.trim() === '' ? null : value
        }
      }
      // Se è già un oggetto/array, assicurati che non sia vuoto
      if (Array.isArray(value) && value.length === 0) return []
      if (typeof value === 'object' && Object.keys(value).length === 0) return null
      return value // Già un oggetto/array valido
    }

    // Normalizza foto_gallery: deve essere un array
    let fotoGallery = parseJsonField(motoData.foto_gallery)
    if (!Array.isArray(fotoGallery)) {
      fotoGallery = []
    }
    // Filtra URL vuoti
    fotoGallery = fotoGallery.filter((url: string) => url && url.trim() !== '')

    // Normalizza promozioni: deve essere un oggetto o null
    let promozioni = parseJsonField(motoData.promozioni)
    if (promozioni && typeof promozioni !== 'object') {
      promozioni = null
    }

    // Normalizza offerte_finanziamento: deve essere un oggetto o null
    let offerteFinanziamento = parseJsonField(motoData.offerte_finanziamento)
    if (offerteFinanziamento && typeof offerteFinanziamento !== 'object') {
      offerteFinanziamento = null
    }

    // Normalizza colori: deve essere un array
    let colori = parseJsonField(motoData.colori)
    if (!Array.isArray(colori)) {
      // Se non è un array, prova a crearlo da colore (singolo) o da stringa
      if (motoData.colore && typeof motoData.colore === 'string') {
        colori = [motoData.colore]
      } else if (Array.isArray(motoData.colore)) {
        colori = motoData.colore
      } else {
        colori = []
      }
    }
    // Filtra colori vuoti
    colori = colori.filter((c: string) => c && c.trim() !== '')

    // Normalizza stato_consegna
    const statoConsegna = motoData.stato_consegna || 'ordinabili'
    if (!['in_pronta_consegna', 'in_arrivo', 'ordinabili'].includes(statoConsegna)) {
      console.warn('⚠️ Stato consegna non valido, uso default "ordinabili"')
    }

    // Normalizza data_arrivo (solo se stato è "in_arrivo")
    let dataArrivo = null
    if (statoConsegna === 'in_arrivo' && motoData.data_arrivo) {
      // Assicurati che sia una data valida
      const date = new Date(motoData.data_arrivo)
      if (!isNaN(date.getTime())) {
        dataArrivo = date.toISOString().split('T')[0] // Formato YYYY-MM-DD
      }
    }

    // Aggiungi la relazione moto_concessionari
    const insertData = {
      moto_id: motoData.moto_id,
      concessionario_id: dealerId,
      disponibile: true,
      prezzo_speciale: motoData.prezzo_speciale || null,
      quantita: motoData.quantita || 1,
      colore: colori.length > 0 ? colori[0] : null, // Mantenuto per compatibilità (primo colore)
      colori: colori, // Array di colori
      stato_consegna: statoConsegna,
      data_arrivo: dataArrivo,
      km_zero: motoData.km_zero || false,
      promozioni: promozioni,
      foto_principale: motoData.foto_principale && motoData.foto_principale.trim() !== '' ? motoData.foto_principale.trim() : null,
      foto_gallery: fotoGallery,
      note: motoData.note && motoData.note.trim() !== '' ? motoData.note.trim() : null,
      tasso_interesse: motoData.tasso_interesse || null,
      durata_mesi: motoData.durata_mesi || null,
      anticipo_percentuale: motoData.anticipo_percentuale || null,
      offerte_finanziamento: offerteFinanziamento,
      selezionata_manualmente: true // Aggiunta manuale dal concessionario
    }

    console.log('📝 Dati da inserire:', JSON.stringify(insertData, null, 2))
    
    // Approccio upsert: prova l'inserimento, se fallisce con 23505 (duplicato), aggiorna
    try {
      console.log('➕ Tentativo inserimento nuovo record...')
      const { data: insertedData, error: insertError } = await supabaseAdmin
        .from('moto_concessionari')
        .insert(insertData)
        .select()

      if (insertError) {
        // Se l'errore è 23505 (duplicate key), aggiorna invece di inserire
        if (insertError.code === '23505') {
          console.log('🔄 Record già esistente (23505), aggiorno invece di inserire')
          
          // Aggiorna il record esistente, assicurandoti che selezionata_manualmente = true
          const updateData = {
            ...insertData,
            selezionata_manualmente: true, // Imposta sempre a true quando aggiunta manualmente
            disponibile: true // Assicurati che sia disponibile
          }

          const { data: updatedData, error: updateError } = await supabaseAdmin
            .from('moto_concessionari')
            .update(updateData)
            .eq('moto_id', motoData.moto_id)
            .eq('concessionario_id', dealerId)
            .select()

          if (updateError) {
            console.error('❌ Error updating moto_concessionari:', updateError)
            console.error('❌ Error code:', updateError.code)
            console.error('❌ Error message:', updateError.message)
            return { 
              success: false, 
              error: `Errore nell'aggiornamento: ${updateError.message || 'Errore sconosciuto'}` 
            }
          }

          console.log('✅ Moto aggiornata con successo!')
          console.log('📊 Data aggiornata:', updatedData)
          return { success: true, data: updatedData, updated: true }
        } else {
          // Altri errori di inserimento
          console.error('❌ Error inserting moto_concessionari:', insertError)
          console.error('❌ Error code:', insertError.code)
          console.error('❌ Error message:', insertError.message)
          console.error('❌ Error details:', insertError.details)
          console.error('❌ Error hint:', insertError.hint)
          
          // Messaggio di errore più dettagliato
          let errorMessage = insertError.message || 'Errore sconosciuto'
          
          // Gestione errori specifici
          if (insertError.code === '23503') {
            errorMessage = 'Errore di riferimento: la moto o il concessionario non esistono nel database.'
          } else if (insertError.code === '23502') {
            errorMessage = 'Campo obbligatorio mancante. Verifica che tutti i campi richiesti siano compilati.'
          } else if (insertError.message) {
            errorMessage = `Errore database: ${insertError.message}`
          }
          
          return { success: false, error: errorMessage }
        }
      }

      // Inserimento riuscito
      console.log('✅ Inserimento completato con successo!')
      console.log('📊 Data inserita:', insertedData)
      return { success: true, data: insertedData, updated: false }
      
    } catch (error: any) {
      // Gestione errori generici
      console.error('❌ Errore generico nell\'operazione:', error)
      return { 
        success: false, 
        error: error.message || 'Errore sconosciuto durante l\'operazione' 
      }
    }

  } catch (error) {
    console.error('Server error:', error)
    return { success: false, error: error.message }
  }
})
