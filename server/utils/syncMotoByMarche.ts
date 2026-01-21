import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * Sincronizza i collegamenti moto-concessionario in base alle marche selezionate
 * @param concessionarioId ID del concessionario
 * @param marcheVecchie Array di marche precedenti
 * @param marcheNuove Array di marche nuove
 */
/**
 * Sincronizza le moto di un concessionario in base alle marche selezionate
 * Semplificato: sincronizza TUTTE le marche, non solo quelle aggiunte/rimosse
 */
export async function syncMotoConcessionarioByMarche(
  concessionarioId: string,
  marcheVecchie: string[] = [],
  marcheNuove: string[] = []
): Promise<{ success: boolean; added: number; removed: number; error?: string }> {
  try {
    console.log('🔄 Sincronizzazione moto per concessionario:', {
      concessionarioId,
      marcheNuove: marcheNuove.length
    })

    // Usa solo le marche nuove (quelle attualmente selezionate)
    const marcheAttuali = Array.isArray(marcheNuove) ? marcheNuove : []
    
    // Normalizza le marche (rimuovi duplicati, trim, case-insensitive)
    const normalizeMarche = (marche: string[]) => 
      [...new Set(marche.map(m => m.trim()).filter(Boolean))].map(m => m.toLowerCase())
    
    const marcheNorm = normalizeMarche(marcheAttuali)

    if (marcheNorm.length === 0) {
      console.log('⚠️ Nessuna marca selezionata, rimuovo tutti i collegamenti automatici')
      // Rimuovi tutti i collegamenti automatici
      const { error: deleteError } = await supabaseAdmin
        .from('moto_concessionari')
        .delete()
        .eq('concessionario_id', concessionarioId)
        .or('selezionata_manualmente.is.null,selezionata_manualmente.eq.false')
      
      return {
        success: !deleteError,
        added: 0,
        removed: 0
      }
    }

    let addedCount = 0
    let removedCount = 0

    // 1. AGGIUNGI: Crea collegamenti per TUTTE le marche selezionate
    {
      // Recupera tutte le moto disponibili e filtra per marche (case-insensitive)
      const { data: allMotos, error: allMotosError } = await supabaseAdmin
        .from('moto')
        .select('id, marca')
        .eq('is_disponibile', true)

      if (allMotosError) {
        console.error('❌ Errore nel recupero moto:', allMotosError)
        throw new Error(`Errore nel recupero moto: ${allMotosError.message}`)
      }

      // Filtra manualmente per marche (case-insensitive)
      const motosFiltered = (allMotos || []).filter(m => {
        const marcaMotoNorm = m.marca?.toLowerCase().trim()
        return marcaMotoNorm && marcheNorm.includes(marcaMotoNorm)
      })

      console.log(`🔍 Trovate ${motosFiltered.length} moto per marche selezionate:`, {
        marche: marcheNorm,
        esempiMoto: motosFiltered.slice(0, 5).map(m => ({ id: m.id, marca: m.marca }))
      })

      if (motosFiltered.length > 0) {
        // Recupera i collegamenti esistenti per evitare duplicati
        const motoIds = motosFiltered.map(m => m.id.toString())
        const { data: existingLinks } = await supabaseAdmin
          .from('moto_concessionari')
          .select('moto_id')
          .eq('concessionario_id', concessionarioId)
          .in('moto_id', motoIds)

        const existingMotoIds = new Set((existingLinks || []).map(l => l.moto_id.toString()))
        
        // Crea solo i collegamenti mancanti
        const motosToLink = motosFiltered.filter(m => 
          !existingMotoIds.has(m.id.toString())
        )

        if (motosToLink.length > 0) {
          const insertData = motosToLink.map(moto => ({
            moto_id: moto.id.toString(),
            concessionario_id: concessionarioId,
            disponibile: true, // ordinabile
            prezzo_speciale: null,
            quantita: 1,
            colore: null,
            promozioni: null,
            foto_principale: null,
            foto_gallery: null,
            note: null,
            selezionata_manualmente: false // Collegamento automatico
          }))

          const { error: insertError } = await supabaseAdmin
            .from('moto_concessionari')
            .insert(insertData)

          if (insertError) {
            console.error('❌ Errore nell\'inserimento collegamenti:', insertError)
            // Non bloccare, continua con la rimozione
          } else {
            addedCount = motosToLink.length
            console.log(`✅ Aggiunti ${addedCount} collegamenti per marche:`, marcheNorm)
            console.log(`📍 Collegamenti creati per concessionario ID: ${concessionarioId}`)
          }
        }
      }
    }

    // 2. RIMUOVI: Elimina collegamenti automatici per marche NON più selezionate
    // Recupera tutte le moto collegate automaticamente a questo concessionario
    const { data: existingAutoLinks } = await supabaseAdmin
      .from('moto_concessionari')
      .select('moto_id')
      .eq('concessionario_id', concessionarioId)
      .or('selezionata_manualmente.is.null,selezionata_manualmente.eq.false')

    if (existingAutoLinks && existingAutoLinks.length > 0) {
      // Recupera le marche delle moto collegate
      const motoIdsAuto = existingAutoLinks.map(l => l.moto_id.toString())
      const { data: motosAuto } = await supabaseAdmin
        .from('moto')
        .select('id, marca')
        .in('id', motoIdsAuto)

      // Filtra quelle che NON sono più nelle marche selezionate
      const motosToRemove = (motosAuto || []).filter(moto => {
        const marcaMotoNorm = moto.marca?.toLowerCase().trim()
        return marcaMotoNorm && !marcheNorm.includes(marcaMotoNorm)
      })

      if (motosToRemove.length > 0) {
        const motoIdsToRemove = motosToRemove.map(m => m.id.toString())
        
        const { error: deleteError } = await supabaseAdmin
          .from('moto_concessionari')
          .delete()
          .eq('concessionario_id', concessionarioId)
          .in('moto_id', motoIdsToRemove)
          .or('selezionata_manualmente.is.null,selezionata_manualmente.eq.false')

        if (deleteError) {
          console.error('❌ Errore nella rimozione collegamenti:', deleteError)
        } else {
          removedCount = motosToRemove.length
          console.log(`✅ Rimossi ${removedCount} collegamenti per marche non più selezionate`)
        }
      }
    }

    return {
      success: true,
      added: addedCount,
      removed: removedCount
    }

  } catch (error: any) {
    console.error('❌ Errore nella sincronizzazione moto per marche:', error)
    return {
      success: false,
      added: 0,
      removed: 0,
      error: error.message
    }
  }
}
