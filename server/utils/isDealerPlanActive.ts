/**
 * Piano commerciale attivo: prima `concessionario_organizzazioni`, poi legacy `concessionari.subscription_status`.
 */
export function isDealerPlanActive(
  org: { abbonamento_stato?: string | null } | null | undefined,
  concessionario: { subscription_status?: string | null } | null | undefined
): boolean {
  const o = org?.abbonamento_stato != null ? String(org.abbonamento_stato).trim().toLowerCase() : ''
  if (o === 'active' || o === 'trialing') return true

  const s = concessionario?.subscription_status != null ? String(concessionario.subscription_status).trim().toLowerCase() : ''
  if (s === 'active') return true

  return false
}

export function isDealerSuspended(concessionario: { status?: string | null } | null | undefined): boolean {
  const st = concessionario?.status != null ? String(concessionario.status).trim().toLowerCase() : ''
  return st === 'suspended'
}
