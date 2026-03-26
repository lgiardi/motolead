import type { SupabaseClient } from '@supabase/supabase-js'
import { syncConcessionarioToOrgSede } from '~/server/utils/syncConcessionarioOrgSede'

function missingTable (msg: string) {
  return /does not exist|schema cache/i.test(msg)
}

/** Risolve `organizzazione_id` per un concessionario; esegue sync se mancante. */
export async function ensureOrgForConcessionario (
  supabase: SupabaseClient,
  concessionarioId: string
): Promise<{ orgId: string | null; error?: string }> {
  const { data: c0, error: e0 } = await supabase
    .from('concessionari')
    .select('id, user_id, organizzazione_id')
    .eq('id', concessionarioId)
    .maybeSingle()
  if (e0 && !missingTable(e0.message || '')) {
    return { orgId: null, error: e0.message }
  }
  if (!c0?.user_id) return { orgId: null, error: 'Concessionario senza user_id' }
  if (c0.organizzazione_id) return { orgId: c0.organizzazione_id }

  const { data: full, error: ef } = await supabase.from('concessionari').select('*').eq('id', concessionarioId).single()
  if (ef || !full) return { orgId: null, error: ef?.message || 'Concessionario non trovato' }

  await syncConcessionarioToOrgSede(supabase, full as any)

  const { data: c1 } = await supabase
    .from('concessionari')
    .select('organizzazione_id')
    .eq('id', concessionarioId)
    .maybeSingle()
  return { orgId: c1?.organizzazione_id ?? null }
}
