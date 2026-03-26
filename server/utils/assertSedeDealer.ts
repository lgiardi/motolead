import type { SupabaseClient } from '@supabase/supabase-js'

export async function resolveOrgIdForUser(supabase: SupabaseClient, userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('concessionario_organizzazioni')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data?.id) return null
  return data.id as string
}

/**
 * Verifica che la sede appartenga all’organizzazione del login.
 */
export async function assertSedeBelongsToUser(
  supabase: SupabaseClient,
  userId: string,
  sedeId: string
): Promise<void> {
  const orgId = await resolveOrgIdForUser(supabase, userId)
  if (!orgId) {
    throw createError({ statusCode: 403, statusMessage: 'Organizzazione non trovata' })
  }
  const { data: sede, error } = await supabase
    .from('concessionario_sedi')
    .select('id, organizzazione_id')
    .eq('id', sedeId)
    .maybeSingle()
  if (error || !sede || (sede as { organizzazione_id: string }).organizzazione_id !== orgId) {
    throw createError({ statusCode: 400, statusMessage: 'Sede non valida per il tuo account' })
  }
}

/**
 * Elenco sedi dell’organizzazione del login (o [] se tabella/org assenti).
 */
export async function listSediForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<{ id: string; nome: string | null; citta: string | null; via: string | null }[]> {
  const orgId = await resolveOrgIdForUser(supabase, userId)
  if (!orgId) return []
  const { data, error } = await supabase
    .from('concessionario_sedi')
    .select('id, nome, citta, via')
    .eq('organizzazione_id', orgId)
    .order('created_at', { ascending: true })
  if (error) return []
  return (data || []) as { id: string; nome: string | null; citta: string | null; via: string | null }[]
}
