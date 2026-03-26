import { syncAllConcessionariMoto } from '../../utils/syncAllConcessionariMoto'

/**
 * Endpoint per sincronizzare TUTTI i concessionari con le loro moto
 * Da chiamare una volta per collegare tutti i concessionari esistenti
 */
export default defineEventHandler(async (event) => {
  try {
    console.log('🔄 Richiesta sincronizzazione TUTTI i concessionari...')
    
    const result = await syncAllConcessionariMoto()
    
    return {
      success: result.success,
      total: result.total,
      errors: result.errors,
      message: `Sincronizzazione completata: ${result.total} collegamenti creati, ${result.errors} errori`
    }
  } catch (error: any) {
    console.error('❌ Errore nella sincronizzazione:', error)
    return {
      success: false,
      total: 0,
      errors: 1,
      error: error.message
    }
  }
})
