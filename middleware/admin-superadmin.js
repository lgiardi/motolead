/**
 * Middleware per area admin: solo superadmin (email in NUXT_SUPERADMIN_EMAIL) può accedere.
 * Da usare con definePageMeta({ middleware: ['admin-superadmin'] }) nella pagina /admin.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient()
  try {
    const { data: { session }, error } = await supabase.auth.getSession()
    if (error || !session) {
      return navigateTo('/auth/login?redirect=' + encodeURIComponent(to.fullPath))
    }

    const token = session.access_token
    const res = await $fetch('/api/admin/me', {
      headers: { Authorization: 'Bearer ' + token }
    }).catch((err) => {
      if (err?.statusCode === 403 || err?.statusCode === 401) return null
      throw err
    })

    if (!res || !res.ok) {
      return navigateTo('/')
    }
    return
  } catch (e) {
    console.error('Middleware admin-superadmin:', e)
    return navigateTo('/auth/login?redirect=' + encodeURIComponent(to.fullPath))
  }
})
