import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

/**
 * Svuota le tabelle moto, moto_concessionari, concessionari
 * e elimina gli account auth (e record utenti) dei concessionari.
 * Solo superadmin. L'utente deve aver dato consenso esplicito.
 */
export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()

  // 1) Recupera tutti i user_id dai concessionari (per eliminare account auth e utenti)
  const { data: concessionari, error: selError } = await supabase
    .from('concessionari')
    .select('id, user_id')
  if (selError) {
    throw createError({
      statusCode: 500,
      statusMessage: `Errore lettura concessionari: ${selError.message}`
    })
  }
  const userIds = (concessionari || []).map((c) => c.user_id).filter(Boolean) as string[]

  // 2) Ordine rispettando FK: prima moto_concessionari, poi moto, poi concessionari
  const { error: errMc } = await supabase.from('moto_concessionari').delete().neq('concessionario_id', '00000000-0000-0000-0000-000000000000')
  if (errMc) {
    throw createError({
      statusCode: 500,
      statusMessage: `Errore svuotamento moto_concessionari: ${errMc.message}`
    })
  }

  const { error: errMoto } = await supabase.from('moto').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  if (errMoto) {
    throw createError({
      statusCode: 500,
      statusMessage: `Errore svuotamento moto: ${errMoto.message}`
    })
  }

  const { error: errConc } = await supabase.from('concessionari').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  if (errConc) {
    throw createError({
      statusCode: 500,
      statusMessage: `Errore svuotamento concessionari: ${errConc.message}`
    })
  }

  // 3) Rimuovi record tabella utenti (profilo concessionario)
  for (const uid of userIds) {
    await supabase.from('utenti').delete().eq('id', uid)
  }

  // 4) Elimina account auth dei concessionari
  for (const uid of userIds) {
    const { error: authErr } = await supabase.auth.admin.deleteUser(uid)
    if (authErr) {
      console.warn(`auth.admin.deleteUser ${uid}:`, authErr.message)
    }
  }

  return {
    success: true,
    message: 'Dataentry azzerato: moto, moto_concessionari, concessionari svuotate; account concessionari eliminati.',
    deletedAuthAccounts: userIds.length
  }
})
