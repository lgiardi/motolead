import type { SupabaseClient } from '@supabase/supabase-js'

function isMissingTableError (msg: string) {
  return /does not exist|schema cache/i.test(msg)
}

/** Aggiorna `offre_vendita` / `offre_assistenza` sulla sede legata al concessionario legacy. */
export async function patchLegacySedeOperativita (
  supabase: SupabaseClient,
  concessionarioId: string,
  opts: { offre_vendita?: boolean; offre_assistenza?: boolean }
): Promise<void> {
  if (opts.offre_vendita === undefined && opts.offre_assistenza === undefined) return
  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString()
  }
  if (opts.offre_vendita !== undefined) patch.offre_vendita = opts.offre_vendita
  if (opts.offre_assistenza !== undefined) patch.offre_assistenza = opts.offre_assistenza
  const { error } = await supabase
    .from('concessionario_sedi')
    .update(patch)
    .eq('legacy_concessionario_id', concessionarioId)
  if (error && !isMissingTableError(error.message || '')) {
    console.error('[patchLegacySedeOperativita]', error.message)
  }
}
