/**
 * Restituisce i parametri per le chiamate API admin (header Authorization).
 * Usare dopo getSession() per ottenere il token.
 * @param {string} token - session.access_token da Supabase
 */
export function useAdminApi(token) {
  if (!token) {
    return { headers: {}, fetchAdmin: () => Promise.reject(new Error('Token mancante')) }
  }
  const headers = { Authorization: `Bearer ${token}` }
  return {
    headers,
    async fetchAdmin(url, options = {}) {
      return $fetch(url, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) }
      })
    }
  }
}
