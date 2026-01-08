// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  pages: true,
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false }, // Disabilitato per velocizzare l'avvio
  modules: ['@nuxtjs/tailwindcss'],
  // Disabilita auto-imports non necessari per velocità
  imports: {
    autoImport: true
  },
  devServer: {
    port: process.env.PORT ? parseInt(process.env.PORT) : 3002,
    // Ottimizzazioni per velocizzare l'avvio
    timing: false, // Disabilita il timing report
    host: process.env.HOST || 'localhost' // Limita all'host locale per velocità in dev
  },
  // Ottimizzazioni per il build e sviluppo
  experimental: {
    payloadExtraction: false, // Non estrarre payload per velocizzare
    watcher: 'chokidar-granular' // Usa watcher più veloce
  },
  // Ottimizzazioni Vite
  vite: {
    optimizeDeps: {
      include: ['@supabase/supabase-js'], // Pre-carica Supabase
      exclude: ['@nuxtjs/supabase', 'app.js', './app.js', '/app.js'], // Escludi il modulo Nuxt Supabase e app.js
      force: false, // Non forzare re-ottimizzazione ad ogni avvio
      esbuildOptions: {
        target: 'esnext' // Usa target moderno per velocità
      }
    },
    // Escludi app.js completamente da Vite
    resolve: {
      alias: {
        // Non processare app.js
      }
    },
    // Ottimizzazioni per velocità
    esbuild: {
      treeShaking: true,
      legalComments: 'none' // Rimuovi commenti legali
    },
    build: {
      minify: false, // Disabilita minificazione per evitare errori
      rollupOptions: {
        external: (id) => {
          // Escludi app.js e qualsiasi file che contiene app.js
          if (id && (id.includes('app.js') || id === 'app.js' || id.endsWith('/app.js') || id.includes('\\app.js'))) {
            return true
          }
          // Escludi anche .output durante il build (non esiste ancora)
          if (id && (id.includes('.output') || id.includes('/.output/') || id.includes('\\.output\\'))) {
            return true
          }
          return false
        },
        output: {
          manualChunks: undefined, // Disabilita code splitting per dev (più veloce)
          // Disabilita la minificazione dei nomi delle variabili per evitare conflitti
          compact: false
        },
        // Disabilita tree shaking aggressivo che potrebbe causare conflitti
        treeshake: {
          moduleSideEffects: 'no-external'
        }
      }
    },
    server: {
      warmup: {
        clientFiles: [] // Non preriscaldare file client all'avvio
      },
      watch: {
        // Escludi cartelle con molti file dal file watching (velocizza drasticamente l'avvio)
        ignored: [
          '**/downloaded-images/**',
          '**/node_modules/**',
          '**/.git/**',
          '**/public/uploads/**',
          '**/docs/**',
          '**/migrations/**',
          '**/data/imports/**',
          '**/app.js', // Escludi app.js dal watching (è solo per Plesk)
          '**/.output/**' // Escludi .output dal watching
        ],
        // Usa polling solo se necessario (più lento ma più affidabile)
        usePolling: false
      },
      fs: {
        // Limita l'accesso ai file per sicurezza e velocità
        strict: false,
        allow: ['..']
      }
    }
  },
  // Ottimizzazioni per il server
      nitro: {
    compressPublicAssets: false, // Disabilita compressione in dev
    minify: false, // Disabilita minificazione per evitare errori di build
    sourceMap: true, // Abilita source map per debug
    // Assicura che tutti i chunk vengano generati correttamente
    experimental: {
      wasm: false
    },
    rollup: {
      output: {
        // Mantieni i nomi dei file prevedibili
        chunkFileNames: 'chunks/[name]-[hash].mjs',
        entryFileNames: '[name].mjs'
      }
    },
    // Disabilita la minificazione dei nomi per evitare conflitti con 'h'
    experimental: {
      wasm: false
    },
    // Ottimizzazioni aggiuntive per velocità
    experimental: {
      watcher: false // Disabilita file watcher di Nitro (usa quello di Vite)
    },
    // Escludi file dal watching
    ignore: [
      '**/downloaded-images/**',
      '**/node_modules/**',
      '**/.git/**',
      '**/docs/**',
      '**/migrations/**',
      '**/data/imports/**',
      '**/app.js', // Escludi app.js dal build (è solo per Plesk)
      '**/.output/**' // Escludi .output dal build (viene generato dopo)
    ]
  },
  runtimeConfig: {
    public: {
      // Supabase - usa variabili d'ambiente se disponibili, altrimenti valori di default
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'
    },
    // Server-side only (SMTP) - usa variabili d'ambiente se disponibili
    smtpHost: process.env.SMTP_HOST || 'authsmtp.securemail.pro',
    smtpPort: process.env.SMTP_PORT || '465',
    smtpUser: process.env.SMTP_USER || 'info@prontomoto.it',
    smtpPass: process.env.SMTP_PASS || 'Judin6lt#123',
    smtpAdminEmail: process.env.SMTP_ADMIN_EMAIL || 'info@prontomoto.it',
    smtpSenderName: process.env.SMTP_SENDER_NAME || 'ProntoMoto',
    // Supabase Service Key per creazione account automatica
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'
  }
})


