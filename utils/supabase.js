import { createClient } from '@supabase/supabase-js'
import { useRuntimeConfig } from 'nuxt/app'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js'

let client = null

function getSupabase () {
  if (client) return client
  const config = useRuntimeConfig()
  const url = config.public?.supabaseUrl || process.env.NUXT_PUBLIC_SUPABASE_URL || SUPABASE_URL
  const key = config.public?.supabaseAnonKey || process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY
  client = createClient(url, key)
  return client
}

/** Client Supabase singleton: usa runtimeConfig (env) con fallback a supabase-config solo in dev se .env assente */
export const supabase = new Proxy({}, {
  get (_, prop) {
    return getSupabase()[prop]
  }
})
