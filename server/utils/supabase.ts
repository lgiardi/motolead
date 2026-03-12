import { createClient } from '@supabase/supabase-js'

const DEFAULT_SUPABASE_URL = 'https://xffcrstnyfjthlaurlyx.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

let anonClient: ReturnType<typeof createClient> | null = null
let serviceClient: ReturnType<typeof createClient> | null = null

const getSupabaseConfig = () => {
  const config = useRuntimeConfig()
  const url =
    config.public?.supabaseUrl ||
    process.env.NUXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  const anonKey =
    config.public?.supabaseAnonKey ||
    process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_ANON_KEY
  const serviceKey =
    config.supabaseServiceRoleKey ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  return { url, anonKey, serviceKey }
}

export const getSupabaseClient = () => {
  if (anonClient) return anonClient
  const { url, anonKey } = getSupabaseConfig()
  anonClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })
  return anonClient
}

export const getSupabaseServiceClient = () => {
  if (serviceClient) return serviceClient
  const { url, serviceKey, anonKey } = getSupabaseConfig()
  const key = serviceKey || anonKey
  serviceClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })
  return serviceClient
}

export const getSupabaseAuthClient = (token: string) => {
  const { url, anonKey } = getSupabaseConfig()
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`
      }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })
}
