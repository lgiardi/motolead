import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { requireBearerUser } from '~/server/utils/dealerAuth'

/**
 * Dopo la registrazione Auth: crea (idempotente) concessionario_organizzazioni + riga utenti dealer.
 */
export default defineEventHandler(async (event) => {
  const user = await requireBearerUser(event)
  const supabase = getSupabaseServiceClient()

  const email = (user.email || '').trim().toLowerCase() || 'noreply@placeholder.local'
  const nome =
    email && email.includes('@')
      ? email.split('@')[0]!.replace(/[.+_]/g, ' ').trim() || 'Concessionario'
      : 'Concessionario'

  const { data: existingOrg, error: selErr } = await supabase
    .from('concessionario_organizzazioni')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (selErr && !/does not exist|schema cache/i.test(selErr.message || '')) {
    console.error('[register-org] org select:', selErr.message)
    throw createError({ statusCode: 500, statusMessage: selErr.message })
  }

  let orgId = existingOrg?.id as string | undefined

  if (!orgId) {
    const { data: ins, error: insErr } = await supabase
      .from('concessionario_organizzazioni')
      .insert({
        user_id: user.id,
        nome,
        email,
      })
      .select('id')
      .single()

    if (insErr) {
      if (/does not exist|schema cache/i.test(insErr.message || '')) {
        throw createError({
          statusCode: 503,
          statusMessage: 'Schema organizzazioni non ancora migrato. Applica lo SQL in archivio delete/server/utils/concessionario_org_sede.sql su Supabase.',
        })
      }
      throw createError({ statusCode: 500, statusMessage: insErr.message })
    }
    orgId = ins.id
  }

  const { data: existingUtente } = await supabase.from('utenti').select('id').eq('id', user.id).maybeSingle()
  if (!existingUtente) {
    const { error: utErr } = await supabase.from('utenti').insert({
      id: user.id,
      nome,
      email,
      user_type: 'concessionario',
      created_at: new Date().toISOString(),
    })
    if (utErr && !/duplicate|unique|23505/i.test(utErr.message || '')) {
      console.warn('[register-org] utenti insert:', utErr.message)
    }
  }

  return { success: true, orgId }
})
