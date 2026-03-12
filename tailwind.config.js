/** @type {import('tailwindcss').Config} */
export default {
    content: [
      './components/**/*.{vue,js,ts}',
      './layouts/**/*.vue',
      './pages/**/*.vue',
      './app.vue',
      './plugins/**/*.{js,ts}',
      './error.vue'
    ],
    // Ottimizzazioni per velocità
    corePlugins: {
      // Disabilita plugin non utilizzati per velocità
      preflight: true
    },
    // Riduci la dimensione del CSS generato
    safelist: [],
    theme: {
      extend: {
        colors: {
          prontoVerde: '#8abf44',
          prontoNero: '#111827',
          prontoBg: '#f8fafc'
        },
        fontFamily: {
          sans: ['Inter', 'sans-serif'],
          app: ['Plus Jakarta Sans', 'sans-serif']
        }
      }
    },
    plugins: [],
    // Ottimizzazioni per build più veloce
    future: {
      hoverOnlyWhenSupported: true
    }
  }
  