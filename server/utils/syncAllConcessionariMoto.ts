import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * Sincronizza TUTTI i concessionari con le loro moto in base alle marche selezionate
 * Da eseguire una volta per collegare tutti i concessionari esistenti
 */
export async function syncAllConcessionariMoto(): Promise<{ success: boolean; total: number; errors: number }> {
  try {
    console.log('🔄 Inizio sincronizzazione TUTTI i concessionari...')

    // 1. Recupera TUTTI i concessionari con marche selezionate
    const { data: concessionari, error: concError } = await supabaseAdmin
      .from('concessionari')
      .select('id, marchi_trattati')
      .not('marchi_trattati', 'is', null)

    if (concError) {
      console.error('❌ Errore nel recupero concessionari:', concError)
      throw new Error(`Errore nel recupero concessionari: ${concError.message}`)
    }

    if (!concessionari || concessionari.length === 0) {
      console.log('⚠️ Nessun concessionario con marche selezionate trovato')
      return { success: true, total: 0, errors: 0 }
    }

    console.log(`📊 Trovati ${concessionari.length} concessionari con marche selezionate`)

    // 2. Recupera TUTTE le moto disponibili (una volta sola)
    const { data: allMotos, error: motosError } = await supabaseAdmin
      .from('moto')
      .select('id, marca')
      .eq('is_disponibile', true)

    if (motosError) {
      console.error('❌ Errore nel recupero moto:', motosError)
      throw new Error(`Errore nel recupero moto: ${motosError.message}`)
    }

    console.log(`📊 Trovate ${allMotos?.length || 0} moto disponibili`)

    // 3. Crea mappa marca -> moto per lookup veloce
    const motoByMarca = new Map<string, any[]>()
    ;(allMotos || []).forEach(moto => {
      const marcaNorm = moto.marca?.toLowerCase().trim()
      if (marcaNorm) {
        if (!motoByMarca.has(marcaNorm)) {
          motoByMarca.set(marcaNorm, [])
        }
        motoByMarca.get(marcaNorm)!.push(moto)
      }
    })

    let totalLinked = 0
    let errors = 0

    // 4. Per ogni concessionario, collega le moto delle sue marche
    for (const conc of concessionari) {
      const marche = Array.isArray(conc.marchi_trattati) ? conc.marchi_trattati : []
      if (marche.length === 0) continue

      const marcheNorm = marche.map(m => m.toLowerCase().trim()).filter(Boolean)
      
      // Trova tutte le moto delle marche del concessionario
      const motoToLink: any[] = []
      marcheNorm.forEach(marcaNorm => {
        const moto = motoByMarca.get(marcaNorm) || []
        motoToLink.push(...moto)
      })

      if (motoToLink.length === 0) {
        console.log(`⚠️ Concessionario ${conc.id}: nessuna moto trovata per marche:`, marche)
        continue
      }

      // Recupera collegamenti esistenti per evitare duplicati
      const motoIds = motoToLink.map(m => m.id.toString())
      const { data: existingLinks } = await supabaseAdmin
        .from('moto_concessionari')
        .select('moto_id')
        .eq('concessionario_id', conc.id)
        .in('moto_id', motoIds)

      const existingMotoIds = new Set((existingLinks || []).map(l => l.moto_id.toString()))
      
      // Crea solo i collegamenti mancanti
      const motosToLink = motoToLink.filter(m => !existingMotoIds.has(m.id.toString()))

      if (motosToLink.length > 0) {
        const insertData = motosToLink.map(moto => ({
          moto_id: moto.id.toString(),
          concessionario_id: conc.id,
          disponibile: true,
          prezzo_speciale: null,
          quantita: 1,
          colore: null,
          promozioni: null,
          foto_principale: null,
          foto_gallery: null,
          note: null,
          selezionata_manualmente: false
        }))

        const { error: insertError } = await supabaseAdmin
          .from('moto_concessionari')
          .insert(insertData)

        if (insertError) {
          console.error(`❌ Errore per concessionario ${conc.id}:`, insertError)
          errors++
        } else {
          totalLinked += motosToLink.length
          console.log(`✅ Concessionario ${conc.id}: collegati ${motosToLink.length} moto`)
        }
      } else {
        console.log(`ℹ️ Concessionario ${conc.id}: tutti i collegamenti già esistenti`)
      }
    }

    console.log(`✅ Sincronizzazione completata: ${totalLinked} collegamenti creati, ${errors} errori`)
    return {
      success: true,
      total: totalLinked,
      errors
    }

  } catch (error: any) {
    console.error('❌ Errore nella sincronizzazione:', error)
    return {
      success: false,
      total: 0,
      errors: 1
    }
  }
}
