import { getSupabaseAuthClient } from '~/server/utils/supabase'
import type { H3Event } from 'h3'

/**
 * Verifica che la richiesta sia effettuata da un utente con email superadmin.
 * Legge il token da Authorization: Bearer <token>.
 * Restituisce l'utente se autorizzato, altrimenti lancia createError 401/403.
 */
export async function requireSuperadmin(event: H3Event) {
  const config = useRuntimeConfig()
  const superadminEmail = (config.superadminEmail as string) || ''
  if (!superadminEmail.trim()) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Configurazione superadmin non presente. Imposta NUXT_SUPERADMIN_EMAIL (o SUPERADMIN_EMAIL) in Vercel → Environment Variables.'
    })
  }

  const authHeader = getHeader(event, 'authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Token di autenticazione richiesto'
    })
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Token non valido'
    })
  }

  const supabaseAuth = getSupabaseAuthClient(token)
  const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token)

  if (authError || !user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Token non valido o utente non autenticato'
    })
  }

  const email = (user.email || '').trim().toLowerCase()
  const expected = superadminEmail.trim().toLowerCase()
  if (email !== expected) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Accesso riservato al superadmin'
    })
  }

  return { user }
}
