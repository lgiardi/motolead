// Entry point per Plesk Node.js con Passenger
// Plesk usa Passenger per eseguire applicazioni Node.js
// Questo file viene copiato nella root dopo il build

import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import { existsSync, readdirSync } from 'fs'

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
  './.output/server/index.mjs',
  './.output/server/index.js',
  resolve(__dirname, '.output/server/index.mjs'),
  resolve(__dirname, '.output/server/index.js')
]

for (const path of possiblePaths) {
  try {
    // Per percorsi relativi, prova direttamente
    if (path.startsWith('./')) {
      serverPath = path
      console.log(`🔍 Provo percorso relativo: ${path}`)
      break
    }
    // Per percorsi assoluti, verifica che esista
    if (existsSync(path)) {
      console.log(`✅ Trovato server in: ${path}`)
      serverPath = path
      break
    }
  } catch (e) {
    console.log(`❌ Percorso non valido: ${path}`)
  }
}

if (!serverPath) {
  console.error('❌ Errore: Impossibile trovare .output/server/index.mjs o index.js')
  console.error('📁 Directory corrente:', __dirname)
  try {
    console.error('📁 Contenuto directory:', readdirSync(__dirname).join(', '))
    if (existsSync(resolve(__dirname, '.output'))) {
      console.error('📁 Contenuto .output:', readdirSync(resolve(__dirname, '.output')).join(', '))
      if (existsSync(resolve(__dirname, '.output/server'))) {
        console.error('📁 Contenuto .output/server:', readdirSync(resolve(__dirname, '.output/server')).join(', '))
      }
    }
  } catch (e) {
    console.error('Errore nel leggere directory:', e.message)
  }
  process.exit(1)
}

console.log(`✅ Userò il percorso: ${serverPath}`)

// Importa e avvia il server - usa import() dinamico invece di await top-level
import(serverPath)
  .then((serverModule) => {
    const createServer = serverModule.createServer || serverModule.default?.createServer || serverModule.default
    
    if (!createServer) {
      throw new Error('createServer non trovato nel modulo server')
    }
    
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
  })
  .catch((error) => {
    console.error('❌ Errore durante l\'importazione del server:', error)
    console.error('Stack:', error.stack)
    console.error('Percorso tentato:', serverPath)
    process.exit(1)
  })
