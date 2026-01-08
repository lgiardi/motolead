// Entry point per Plesk con Phusion Passenger
// Soluzione semplificata basata su: https://stackoverflow.com/questions/75613853/how-to-deploy-nuxt3-on-plesk-using-phusion-passenger
// Il ./ all'inizio è IMPORTANTE per Phusion Passenger
// Usa import dinamico per evitare che Rollup processi questo file durante il build

// Usa una funzione async per evitare che Rollup processi l'import
(async () => {
  try {
    await import('./.output/server/index.mjs')
  } catch (error) {
    console.error('Errore nel caricamento del server:', error)
    process.exit(1)
  }
})()
