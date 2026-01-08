// Entry point per Plesk con Phusion Passenger
// Soluzione semplificata basata su: https://stackoverflow.com/questions/75613853/how-to-deploy-nuxt3-on-plesk-using-phusion-passenger
// Il ./ all'inizio è IMPORTANTE per Phusion Passenger

import('./.output/server/index.mjs');
