// nuxt.config.ts
export default defineNuxtConfig({
  pages: true,
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss'],
  css: ['leaflet/dist/leaflet.css'],

  devServer: {
    port: 3002
  },

  // HMR stabile su Windows/Cursor + esclude cartelle pesanti dal watcher
  vite: {
    viteNode: {
      requestTimeout: 180000, // 3 minuti (prova 120000 o 300000 se serve)
      maxRetryAttempts: 3
    },
    server: {
      hmr: {
        overlay: true, // Mostra overlay degli errori
        clientPort: 3002, // Porta per il client HMR
        protocol: 'ws',
        host: 'localhost'
      },
      watch: {
        usePolling: true,
        interval: 200,
        ignored: [
          '**/downloaded-images/**',
          '**/data/**',
          '**/docs/**',
          '**/migrations/**',
          '**/.git/**',
          '**/node_modules/**',
          '**/.nuxt/**',
          '**/.output/**'
        ]
      }
    }
  },

  runtimeConfig: {
    public: {
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || ''
    },

    // Server-side only
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: process.env.SMTP_PORT || '465',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpAdminEmail: process.env.SMTP_ADMIN_EMAIL || '',
    smtpSenderName: process.env.SMTP_SENDER_NAME || 'ProntoMoto',

    // Server-side only
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    
    // Google Places API
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || ''
  }
})
