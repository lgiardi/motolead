// Entry point per Plesk Node.js
// Questo file viene copiato nella root dopo il build dallo script .plesk-deploy.sh

import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { createServer } from './.output/server/index.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const port = process.env.PORT || 3000
const host = process.env.HOST || '0.0.0.0'

console.log('🚀 Avvio server ProntoMoto...')
console.log(`📁 Directory corrente: ${__dirname}`)
console.log(`🌐 Porta: ${port}, Host: ${host}`)
console.log(`📦 Ambiente: ${process.env.NODE_ENV || 'production'}`)

// Avvia il server Nuxt
try {
  const server = createServer()
  
  server.listen(port, host, () => {
    console.log(`✅ Server ProntoMoto avviato con successo su http://${host}:${port}`)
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
} catch (error) {
  console.error('❌ Errore durante l\'avvio del server:', error)
  console.error('Stack:', error.stack)
  process.exit(1)
}
