// Entry point per Plesk Node.js
// Questo file viene copiato nella root dopo il build dallo script .plesk-deploy.sh
// Usa l'entrypoint Nitro generato da Nuxt (.mjs)

import { createServer } from './.output/server/index.mjs'

const port = process.env.PORT || 3000
const host = process.env.HOST || '0.0.0.0'

// Avvia il server Nuxt
const server = createServer()

server.listen(port, host, () => {
  console.log(`🚀 Server ProntoMoto avviato su http://${host}:${port}`)
  console.log(`📦 Ambiente: ${process.env.NODE_ENV || 'production'}`)
})

// Gestione errori
server.on('error', (error) => {
  console.error('❌ Errore nel server:', error)
  process.exit(1)
})

// Gestione shutdown graceful
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM ricevuto, chiusura graceful del server...')
  server.close(() => {
    console.log('✅ Server chiuso correttamente')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('🛑 SIGINT ricevuto, chiusura graceful del server...')
  server.close(() => {
    console.log('✅ Server chiuso correttamente')
    process.exit(0)
  })
})
