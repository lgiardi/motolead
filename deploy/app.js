// Entry point per Plesk Node.js
// Versione semplificata e testata

import { createServer } from './.output/server/index.mjs'

const port = process.env.PORT || 3000
const host = process.env.HOST || '0.0.0.0'

console.log(`🚀 Avvio server ProntoMoto su ${host}:${port}`)

const server = createServer()

server.listen(port, host, () => {
  console.log(`✅ Server avviato con successo`)
})

server.on('error', (error) => {
  console.error('❌ Errore:', error)
  process.exit(1)
})
