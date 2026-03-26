import type { H3Event } from 'h3'
import { getSupabaseAuthClient } from '~/server/utils/supabase'

/**
 * Utente autenticato da Authorization: Bearer (qualsiasi account Supabase).
 */
export async function getUserFromBearer(event: H3Event) {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { user: null as null | { id: string; email?: string | null }, error: 'missing_token' as const }
  }
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) {
    return { user: null, error: 'empty_token' as const }
  }
  const supabaseAuth = getSupabaseAuthClient(token)
  const { data: { user }, error } = await supabaseAuth.auth.getUser(token)
  if (error || !user) {
    return { user: null, error: 'invalid_token' as const }
  }
  return { user, error: null as null }
}

export async function requireBearerUser(event: H3Event) {
  const { user, error } = await getUserFromBearer(event)
  if (!user) {
    const msg =
      error === 'missing_token'
        ? 'Token di autenticazione richiesto'
        : 'Token non valido o utente non autenticato'
    throw createError({ statusCode: 401, statusMessage: msg })
  }
  return user
}
