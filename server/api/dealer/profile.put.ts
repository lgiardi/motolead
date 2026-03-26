import { syncMotoConcessionarioByMarche } from '../../utils/syncMotoByMarche'
import { syncConcessionarioToOrgSede } from '../../utils/syncConcessionarioOrgSede'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

const supabaseAdmin = getSupabaseServiceClient()

function normalizePublicEmail (email: unknown): string | null {
  if (email == null) return null
  if (typeof email !== 'string') return null
  const t = email.trim().toLowerCase()
  return t || null
}

/** Conflitto solo se l’email è già usata da un altro account (altro user_id). */
function emailBelongsToOtherUser (
  row: { user_id?: string | null } | null,
  userId: string
): boolean {
  if (!row) return false
  const owner = row.user_id != null ? String(row.user_id) : ''
  return owner !== '' && owner !== String(userId)
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { user_id, updateData } = body

    if (!user_id || !updateData) {
      return { success: false, error: 'Missing user_id or updateData' }
    }

    const userIdStr = String(user_id)

    console.log('Updating dealer profile for user:', user_id)
    console.log('Update data:', updateData)

    if (updateData.email !== undefined) {
      updateData.email = normalizePublicEmail(updateData.email)
    }

    // Normalizza marche: accetta marchi_trattati (legacy) o marche_ufficiali, salva sempre come marche_ufficiali
    if (updateData.marchi_trattati !== undefined) {
      updateData.marche_ufficiali = Array.isArray(updateData.marchi_trattati) ? updateData.marchi_trattati : []
      delete updateData.marchi_trattati
    }
    if (updateData.marche_ufficiali !== undefined && !Array.isArray(updateData.marche_ufficiali)) {
      updateData.marche_ufficiali = []
    }
    if (updateData.servizi && !Array.isArray(updateData.servizi)) {
      updateData.servizi = []
    }

    // Email pubblica: unicità tra concessionari (stesso user_id = stesso negozio, sempre consentito)
    if (updateData.email) {
      const { data: ownerByEmail, error: checkError } = await supabaseAdmin
        .from('concessionari')
        .select('id, email, user_id')
        .eq('email', updateData.email)
        .maybeSingle()

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking email:', checkError)
        return { success: false, error: 'Errore nella verifica dell\'email' }
      }

      if (emailBelongsToOtherUser(ownerByEmail, userIdStr)) {
        console.error('Email già in uso da altro account:', updateData.email)
        return {
          success: false,
          error: 'Questa email è già utilizzata da un altro concessionario. Scegli un\'altra email.'
        }
      }
    }

    // Recupera l'ID del concessionario (non serve più confrontare marche vecchie/nuove)
    const { data: oldDealerData } = await supabaseAdmin
      .from('concessionari')
      .select('id')
      .eq('user_id', user_id)
      .maybeSingle()

    // Aggiorna per user_id
    let { data, error } = await supabaseAdmin
      .from('concessionari')
      .update(updateData)
      .eq('user_id', user_id)
      .select()

    // 0 righe: riprova per id (stesso account, edge case su filtro user_id)
    if (!data || data.length === 0) {
      const { data: rowByUser } = await supabaseAdmin
        .from('concessionari')
        .select('id')
        .eq('user_id', user_id)
        .maybeSingle()

      if (rowByUser?.id) {
        const res = await supabaseAdmin
          .from('concessionari')
          .update(updateData)
          .eq('id', rowByUser.id)
          .select()
        data = res.data
        error = res.error
      }
    }

    // Ancora 0 righe: stessa email già sulla riga dello stesso utente → aggiorna per id
    if ((!data || data.length === 0) && updateData.email) {
      const { data: rowByEmail } = await supabaseAdmin
        .from('concessionari')
        .select('id, user_id')
        .eq('email', updateData.email)
        .maybeSingle()

      if (rowByEmail && String(rowByEmail.user_id || '') === userIdStr) {
        const res = await supabaseAdmin
          .from('concessionari')
          .update(updateData)
          .eq('id', rowByEmail.id)
          .select()
        data = res.data
        error = res.error
      }
    }

    // Nessun record: crea nuovo concessionario
    if (!data || data.length === 0) {
      console.log('No existing record found, creating new dealer...')

      if (updateData.email) {
        const { data: ownerByEmail, error: checkError } = await supabaseAdmin
          .from('concessionari')
          .select('id, user_id')
          .eq('email', updateData.email)
          .maybeSingle()

        if (checkError && checkError.code !== 'PGRST116') {
          console.error('Error checking email:', checkError)
          return { success: false, error: 'Errore nella verifica dell\'email' }
        }

        if (emailBelongsToOtherUser(ownerByEmail, userIdStr)) {
          console.error('Email già in uso:', updateData.email)
          return {
            success: false,
            error: 'Questa email è già utilizzata da un altro concessionario. Scegli un\'altra email.'
          }
        }
      }

      const { data: newDealer, error: createError } = await supabaseAdmin
        .from('concessionari')
        .insert({
          user_id: user_id,
          ...updateData,
          status: 'pending'
        })
        .select()

      if (createError) {
        console.error('Error creating dealer:', createError)
        // Se l'errore è dovuto all'email duplicata, restituisci un messaggio più chiaro
        if (createError.code === '23505' && createError.message.includes('email')) {
          return { 
            success: false, 
            error: 'Questa email è già utilizzata da un altro concessionario. Scegli un\'altra email.' 
          }
        }
        return { success: false, error: createError.message }
      }

      // Sincronizza le moto se sono state modificate le marche
      if (updateData.marche_ufficiali && oldDealerData?.id) {
        const marcheNuove = Array.isArray(updateData.marche_ufficiali)
          ? updateData.marche_ufficiali
          : []
        
        // Esegui sincronizzazione in background (non blocca la risposta)
        // Passa array vuoto come marche vecchie (non serve più il confronto)
        syncMotoConcessionarioByMarche(
          oldDealerData.id,
          [], // Non serve più
          marcheNuove
        ).catch(err => {
          console.error('Errore nella sincronizzazione moto (non bloccante):', err)
        })
      }

      if (newDealer?.[0]) {
        await syncConcessionarioToOrgSede(supabaseAdmin, newDealer[0])
      } else if (newDealer && !Array.isArray(newDealer)) {
        await syncConcessionarioToOrgSede(supabaseAdmin, newDealer)
      }

      return { success: true, data: newDealer, created: true }
    }

    if (error) {
      console.error('Error updating dealer:', error)
      return { success: false, error: error.message }
    }

    // Sincronizza le moto se sono state modificate le marche
    if (updateData.marche_ufficiali && data && data.length > 0) {
      const concessionarioId = data[0].id
      const marcheNuove = Array.isArray(updateData.marche_ufficiali)
        ? updateData.marche_ufficiali
        : []
      
      console.log('🔄 Avvio sincronizzazione moto per marche:', {
        concessionarioId,
        marcheNuove: marcheNuove.length,
        marcheNuoveList: marcheNuove
      })
      
      // Esegui sincronizzazione in background (non blocca la risposta)
      // Passa array vuoto come marche vecchie (non serve più il confronto)
      syncMotoConcessionarioByMarche(
        concessionarioId,
        [], // Non serve più
        marcheNuove
      ).then(result => {
        console.log('✅ Sincronizzazione completata:', {
          success: result.success,
          added: result.added,
          removed: result.removed,
          error: result.error
        })
      }).catch(err => {
        console.error('❌ Errore nella sincronizzazione moto (non bloccante):', err)
      })
    }

    if (data?.[0]) {
      await syncConcessionarioToOrgSede(supabaseAdmin, data[0])
    }

    return { success: true, data: data, created: false }

  } catch (error) {
    console.error('Server error:', error)
    return { success: false, error: error.message }
  }
})
