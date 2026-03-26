function orgPlanActive(org: { abbonamento_stato?: string | null } | null): boolean {
  const o = org?.abbonamento_stato != null ? String(org.abbonamento_stato).trim().toLowerCase() : ''
  return o === 'active' || o === 'trialing'
}

function legacyPlanActive(conc: { subscription_status?: string | null } | null): boolean {
  const s = conc?.subscription_status != null ? String(conc.subscription_status).trim().toLowerCase() : ''
  return s === 'active'
}

function isPlanActive(
  org: { abbonamento_stato?: string | null } | null,
  conc: { subscription_status?: string | null } | null
): boolean {
  return orgPlanActive(org) || legacyPlanActive(conc)
}

function isSuspended(conc: { status?: string | null } | null): boolean {
  const st = conc?.status != null ? String(conc.status).trim().toLowerCase() : ''
  return st === 'suspended'
}

function pathNeedsActivePlan(path: string): boolean {
  const exact = ['/dealer/aggiungi-moto', '/dealer/gestisci-moto', '/dealer/servizi', '/dealer/moto-usate']
  if (exact.includes(path)) return true
  if (path.startsWith('/dealer/modifica-moto/')) return true
  return false
}

export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient()

  try {
    const { data: { session }, error } = await supabase.auth.getSession()

    if (error || !session) {
      return navigateTo('/auth/login')
    }

    const uid = session.user.id
    const role = session.user.user_metadata?.registration_role

    const [{ data: conc }, { data: org }] = await Promise.all([
      supabase
        .from('concessionari')
        .select('id, status, subscription_status')
        .eq('user_id', uid)
        .maybeSingle(),
      supabase
        .from('concessionario_organizzazioni')
        .select('id, abbonamento_stato')
        .eq('user_id', uid)
        .maybeSingle(),
    ])

    const isDealerUser = !!(conc?.id || org?.id || role === 'dealer')

    if (!isDealerUser) {
      return navigateTo('/dashboard')
    }

    if (isSuspended(conc)) {
      return navigateTo('/dashboard?error=suspended')
    }

    if (pathNeedsActivePlan(to.path)) {
      if (!isPlanActive(org, conc)) {
        return navigateTo({ path: '/dealer/dashboard', query: { needplan: '1' } })
      }
    }

    return
  } catch (err) {
    console.error('Errore nel middleware dealer:', err)
    return navigateTo('/auth/login')
  }
})
