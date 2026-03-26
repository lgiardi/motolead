import type { SupabaseClient } from '@supabase/supabase-js'
import { isDealerPlanActive, isDealerSuspended } from '~/server/utils/isDealerPlanActive'

export type DealerPlanContext = {
  org: { abbonamento_stato?: string | null } | null
  concessionario: { id: string; status?: string | null; subscription_status?: string | null } | null
  planActive: boolean
  suspended: boolean
}

export async function loadDealerPlanContext(
  supabase: SupabaseClient,
  userId: string
): Promise<DealerPlanContext> {
  const [{ data: org }, { data: conc }] = await Promise.all([
    supabase.from('concessionario_organizzazioni').select('abbonamento_stato').eq('user_id', userId).maybeSingle(),
    supabase
      .from('concessionari')
      .select('id, status, subscription_status')
      .eq('user_id', userId)
      .maybeSingle(),
  ])

  const orgRow = org as { abbonamento_stato?: string | null } | null
  const concRow = conc as DealerPlanContext['concessionario']

  return {
    org: orgRow,
    concessionario: concRow,
    planActive: isDealerPlanActive(orgRow, concRow),
    suspended: isDealerSuspended(concRow),
  }
}
