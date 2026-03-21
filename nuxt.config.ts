// nuxt.config.ts
export default defineNuxtConfig({
  pages: true,
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  modules: ['@nuxtjs/tailwindcss'],
  css: ['leaflet/dist/leaflet.css', '~/assets/css/lista-mvp.css'],

  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@700;800&display=swap' }
      ]
    }
  },

  devServer: {
    port: 3002
  },

  // HMR stabile su Windows/Cursor + esclude cartelle pesanti dal watcher
  vite: {
    viteNode: {
      requestTimeout: 180000,
      maxRetryAttempts: 3
    },
    optimizeDeps: {
      include: ['@supabase/supabase-js']
    },
    server: {
      hmr: {
        overlay: true, // Mostra overlay degli errori
        clientPort: 3002, // Porta per il client HMR
        protocol: 'ws',
        host: 'localhost'
      },
      watch: {
        usePolling: false,
        ignored: [
          '**/downloaded-images/**',
          '**/data/**',
          '**/docs/**',
          '**/migrations/**',
          '**/.git/**',
          '**/node_modules/**',
          '**/.nuxt/**',
          '**/.output/**',
          '**/brand/**',
          '**/scripts/**'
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
    // Email superadmin per accesso area admin (solo server)
    superadminEmail: process.env.NUXT_SUPERADMIN_EMAIL || process.env.SUPERADMIN_EMAIL || '',

    // Google Places API
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || '',
    // places-autofill: cache (default) | live (da implementare)
    placesAutofillSource: process.env.NUXT_PLACES_AUTOFILL_SOURCE || 'cache'
  }
})
