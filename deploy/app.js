// Entry point per Plesk Node.js con Passenger
// Plesk usa Passenger per eseguire applicazioni Node.js
// Questo file viene copiato nella root dopo il build

import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import { existsSync } from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Plesk imposta la porta tramite process.env.PORT (gestito da Passenger)
const port = process.env.PORT || 3000
const host = process.env.HOST || '0.0.0.0'

console.log('🚀 Avvio server ProntoMoto su Plesk...')
console.log(`📁 Directory applicazione: ${__dirname}`)
console.log(`🌐 Porta: ${port}, Host: ${host}`)
console.log(`📦 Ambiente: ${process.env.NODE_ENV || 'production'}`)

// Prova diversi percorsi per trovare .output/server/index.mjs
let serverPath = null
const possiblePaths = [
  resolve(__dirname, '.output/server/index.mjs'),
  resolve(__dirname, '.output/server/index.js'),
  './.output/server/index.mjs',
  './.output/server/index.js'
]

for (const path of possiblePaths) {
  try {
    if (existsSync(path) || path.startsWith('./')) {
      console.log(`🔍 Tentativo di caricare: ${path}`)
      serverPath = path
      break
    }
  } catch (e) {
    // Continua con il prossimo percorso
  }
}

if (!serverPath) {
  console.error('❌ Errore: Impossibile trovare .output/server/index.mjs o index.js')
  console.error('📁 Directory corrente:', __dirname)
  const fs = await import('fs')
  console.error('📁 Contenuto directory:', fs.readdirSync(__dirname).join(', '))
  process.exit(1)
}

console.log(`✅ Trovato server in: ${serverPath}`)

// Importa e avvia il server
try {
  const { createServer } = await import(serverPath)
  const server = createServer()
  
  server.listen(port, host, () => {
    console.log(`✅ Server ProntoMoto avviato con successo su http://${host}:${port}`)
  })

  // Gestione errori
  server.on('error', (error) => {
    console.error('❌ Errore nel server:', error)
    console.error('Stack:', error.stack)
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
  console.error('❌ Errore durante l\'importazione del server:', error)
  console.error('Stack:', error.stack)
  console.error('Percorso tentato:', serverPath)
  process.exit(1)
}
