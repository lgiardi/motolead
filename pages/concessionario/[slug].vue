<template>
  <div class="min-h-screen w-full bg-white font-sans text-black">
    <HeaderMenu />
    
    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-[#90c149] mx-auto mb-4"></div>
      <div class="text-lg text-gray-600">Caricamento dati concessionario...</div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-center py-12">
      <div class="text-red-600 text-xl font-semibold mb-2">{{ error }}</div>
      <NuxtLink to="/" class="text-[#90c149] hover:underline">Torna alla home</NuxtLink>
    </div>

    <!-- Main Content -->
    <div v-else-if="concessionario" class="w-full px-5 py-4">
      <!-- Hero Landing -->
      <section class="bg-white rounded-2xl shadow-md overflow-hidden mb-8">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-0">
          <div class="lg:col-span-2">
            <div class="relative">
              <div class="flex overflow-x-auto gap-2 scroll-smooth snap-x snap-mandatory">
                <img
                  v-for="(img, index) in heroImages"
                  :key="`hero-${index}`"
                  :src="img"
                  :alt="`${concessionario.nome} foto ${index + 1}`"
                  class="w-full h-64 md:h-96 object-cover snap-center"
                  loading="lazy"
                />
              </div>
              <div class="absolute bottom-4 left-4 bg-black/60 text-white rounded-lg px-3 py-2 text-sm">
                {{ concessionario.nome }} · {{ concessionario.citta }}, {{ concessionario.provincia }}
              </div>
            </div>
          </div>
          <div class="p-6 flex flex-col gap-4">
            <div>
              <h1 class="text-3xl font-bold text-gray-900">{{ concessionario.nome }}</h1>
              <p class="text-gray-600 mt-1">{{ concessionario.indirizzo_completo || `${concessionario.via || ''} ${concessionario.citta || ''}` }}</p>
            </div>
            <div class="flex items-center gap-3">
              <div v-if="concessionario.rating_medio" class="flex items-center gap-2">
                <div class="flex items-center gap-0.5">
                  <svg v-for="i in 5" :key="`hero-star-${i}`" class="w-5 h-5" :class="i <= Math.round(concessionario.rating_medio) ? 'text-yellow-400 fill-current' : 'text-gray-300'" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </div>
                <span class="text-gray-900 font-semibold">{{ concessionario.rating_medio.toFixed(1) }}</span>
                <span class="text-gray-500 text-sm">({{ concessionario.numero_recensioni }} recensioni)</span>
              </div>
            </div>
            <div class="grid grid-cols-1 gap-3 text-sm text-gray-700">
              <!-- Stato apertura stile Google -->
              <div v-if="getStatoApertura" class="flex items-center gap-2">
                <svg class="w-4 h-4" :class="getStatoApertura.aperto ? 'text-green-600' : 'text-red-600'" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span :class="getStatoApertura.colore" class="font-semibold">{{ getStatoApertura.testo }}</span>
                <span class="text-gray-500">· {{ getStatoApertura.dettaglio }}</span>
                <!-- Dropdown orari -->
                <button @click="showOrari = !showOrari" class="ml-1 text-gray-400 hover:text-gray-600">
                  <svg class="w-4 h-4 transition-transform" :class="{'rotate-180': showOrari}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </button>
              </div>
              <!-- Tabella orari espandibile -->
              <div v-if="showOrari && orariFormattati.length > 0" class="bg-gray-50 rounded-lg p-3 mt-1">
                <div v-for="orario in orariFormattati" :key="orario.giorno" class="flex justify-between py-1 text-sm" :class="{'font-semibold text-gray-900': orario.oggi, 'text-gray-600': !orario.oggi}">
                  <span>{{ orario.giorno }}</span>
                  <span>{{ orario.orario }}</span>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4 text-[#90c149]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                </svg>
                <span>{{ concessionario.telefono || 'Contatto su richiesta' }}</span>
              </div>
              <div class="flex items-center gap-2" v-if="concessionario.sito_web">
                <svg class="w-4 h-4 text-[#90c149]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9"></path>
                </svg>
                <a :href="concessionario.sito_web" target="_blank" rel="noopener noreferrer" class="text-[#90c149] hover:underline">Visita il sito ufficiale</a>
              </div>
            </div>
            <div class="flex flex-wrap gap-2 mt-auto">
              <button class="bg-[#90c149] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#7aa83f] transition-colors">Richiedi preventivo</button>
              <button class="border border-[#90c149] text-[#90c149] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-50 transition-colors">Prenota visita</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Sezione SEO -->
      <section class="bg-white rounded-2xl shadow-md p-6 mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Concessionario moto affidabile a {{ concessionario.citta }}</h2>
        <p class="text-gray-700 mb-3">
          {{ concessionario.nome }} è una realtà di riferimento per chi cerca moto nuove, consulenza esperta e servizi post-vendita di alto livello.
          Se stai cercando un concessionario autorevole a {{ concessionario.citta }}, qui trovi un punto vendita completo, con esperienza concreta sul territorio e un supporto continuo al cliente.
        </p>
        <p class="text-gray-700">
          Il nostro obiettivo è offrire un’esperienza superiore rispetto ai portali tradizionali: selezione accurata delle marche, assistenza trasparente e disponibilità immediata.
          Affidati a un team che conosce davvero il mercato delle due ruote e può guidarti nella scelta più adatta alle tue esigenze.
        </p>
      </section>

      <!-- Marchi trattati -->
      <section v-if="marchiLoghi.length > 0" class="bg-white rounded-2xl shadow-md p-6 mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Marchi trattati</h2>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          <div v-for="marca in marchiLoghi" :key="marca.name" class="flex flex-col items-center text-center gap-2">
            <img v-if="marca.logo_url" :src="marca.logo_url" :alt="`Logo ${marca.name}`" class="h-10 object-contain" loading="lazy" />
            <span class="text-sm font-medium text-gray-700">{{ marca.name }}</span>
          </div>
        </div>
      </section>

      <!-- Recensioni Google -->
      <section v-if="testimonials.length > 0" class="bg-white rounded-2xl shadow-md p-6 mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Recensioni dei clienti</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div v-for="(rec, idx) in testimonials" :key="`rec-${idx}`" class="border border-gray-200 rounded-xl p-4">
            <div class="flex items-center gap-2 mb-2">
              <div class="flex items-center gap-0.5">
                <svg v-for="i in 5" :key="`rec-star-${idx}-${i}`" class="w-4 h-4" :class="i <= Math.round(rec.rating || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <span class="text-sm text-gray-700 font-semibold">{{ rec.author }}</span>
            </div>
            <p class="text-sm text-gray-600">{{ rec.content || 'Esperienza positiva con il concessionario.' }}</p>
          </div>
        </div>
      </section>

      <!-- Sezione Perché Sceglierci -->
      <section class="bg-gradient-to-br from-[#90c149]/10 to-white rounded-2xl shadow-md p-6 mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-6">Perché scegliere {{ concessionario.nome }}</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="flex flex-col items-center text-center">
            <div class="w-14 h-14 bg-[#90c149] rounded-full flex items-center justify-center mb-3">
              <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
              </svg>
            </div>
            <h3 class="font-semibold text-gray-900 mb-1">Garanzia ufficiale</h3>
            <p class="text-sm text-gray-600">Moto certificate con garanzia del costruttore e assistenza post-vendita dedicata</p>
          </div>
          <div class="flex flex-col items-center text-center">
            <div class="w-14 h-14 bg-[#90c149] rounded-full flex items-center justify-center mb-3">
              <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
              </svg>
            </div>
            <h3 class="font-semibold text-gray-900 mb-1">Team esperto</h3>
            <p class="text-sm text-gray-600">Consulenti specializzati pronti ad aiutarti nella scelta della moto perfetta</p>
          </div>
          <div class="flex flex-col items-center text-center">
            <div class="w-14 h-14 bg-[#90c149] rounded-full flex items-center justify-center mb-3">
              <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
            <h3 class="font-semibold text-gray-900 mb-1">Finanziamenti su misura</h3>
            <p class="text-sm text-gray-600">Soluzioni di pagamento flessibili con tassi competitivi e approvazione rapida</p>
          </div>
          <div class="flex flex-col items-center text-center">
            <div class="w-14 h-14 bg-[#90c149] rounded-full flex items-center justify-center mb-3">
              <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
              </svg>
            </div>
            <h3 class="font-semibold text-gray-900 mb-1">Consegna veloce</h3>
            <p class="text-sm text-gray-600">Ampia disponibilità in pronta consegna e tempi di attesa ridotti al minimo</p>
          </div>
        </div>
      </section>

      <!-- Sezione FAQ per SEO -->
      <section class="bg-white rounded-2xl shadow-md p-6 mb-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-6">Domande frequenti su {{ concessionario.nome }}</h2>
        <div class="space-y-4">
          <div class="border-b border-gray-200 pb-4">
            <h3 class="font-semibold text-gray-900 mb-2">Dove si trova {{ concessionario.nome }}?</h3>
            <p class="text-gray-600 text-sm">{{ concessionario.nome }} si trova a {{ concessionario.indirizzo_completo || `${concessionario.via || ''} ${concessionario.citta}, ${concessionario.provincia}` }}. Il concessionario è facilmente raggiungibile e dispone di parcheggio per i clienti.</p>
          </div>
          <div class="border-b border-gray-200 pb-4">
            <h3 class="font-semibold text-gray-900 mb-2">Quali marche di moto tratta {{ concessionario.nome }}?</h3>
            <p class="text-gray-600 text-sm">
              <span v-if="marchiLoghi.length > 0">{{ concessionario.nome }} è concessionario ufficiale di {{ marchiLoghi.map(m => m.name).join(', ') }}. Offriamo l'intera gamma di modelli con garanzia ufficiale del costruttore.</span>
              <span v-else>{{ concessionario.nome }} tratta diverse marche di moto con garanzia ufficiale. Contattaci per conoscere la disponibilità completa.</span>
            </p>
          </div>
          <div class="border-b border-gray-200 pb-4">
            <h3 class="font-semibold text-gray-900 mb-2">È possibile provare una moto prima dell'acquisto?</h3>
            <p class="text-gray-600 text-sm">Sì, {{ concessionario.nome }} offre la possibilità di effettuare test ride su appuntamento. Contattaci per prenotare una prova e scoprire la moto che fa per te.</p>
          </div>
          <div v-if="showAllFaq">
            <div class="border-b border-gray-200 pb-4 pt-4">
              <h3 class="font-semibold text-gray-900 mb-2">Offrite finanziamenti per l'acquisto di moto?</h3>
              <p class="text-gray-600 text-sm">Assolutamente sì. {{ concessionario.nome }} collabora con i principali istituti finanziari per offrire soluzioni di pagamento personalizzate: finanziamento classico, leasing, e formule con maxi rata finale.</p>
            </div>
            <div class="border-b border-gray-200 pb-4 pt-4">
              <h3 class="font-semibold text-gray-900 mb-2">Accettate permute con moto usate?</h3>
              <p class="text-gray-600 text-sm">Sì, valutiamo gratuitamente la tua moto usata per una permuta. Il nostro team effettuerà una valutazione trasparente e competitiva del tuo veicolo.</p>
            </div>
            <div class="border-b border-gray-200 pb-4 pt-4">
              <h3 class="font-semibold text-gray-900 mb-2">Quali servizi di officina offrite?</h3>
              <p class="text-gray-600 text-sm">{{ concessionario.nome }} dispone di un'officina attrezzata con tecnici specializzati per tagliandi, manutenzione ordinaria e straordinaria, diagnosi elettronica e installazione accessori originali.</p>
            </div>
          </div>
          <button @click="showAllFaq = !showAllFaq" class="text-[#90c149] font-semibold text-sm hover:underline flex items-center gap-1">
            {{ showAllFaq ? 'Mostra meno' : 'Mostra altre domande' }}
            <svg class="w-4 h-4 transition-transform" :class="{'rotate-180': showAllFaq}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
            </svg>
          </button>
        </div>
      </section>

      <!-- CTA finale -->
      <section class="bg-gradient-to-r from-[#90c149] to-[#7aa83f] rounded-2xl shadow-lg p-8 mb-8 text-center text-white">
        <h2 class="text-2xl md:text-3xl font-bold mb-3">Pronto a trovare la tua prossima moto?</h2>
        <p class="text-white/90 mb-6 max-w-2xl mx-auto">Contatta {{ concessionario.nome }} per una consulenza gratuita. Il nostro team è pronto ad aiutarti a scegliere la moto perfetta per le tue esigenze.</p>
        <div class="flex flex-col sm:flex-row gap-4 justify-center">
          <a v-if="concessionario.telefono" :href="`tel:${concessionario.telefono}`" class="bg-white text-[#90c149] px-8 py-3 rounded-xl font-semibold hover:bg-gray-100 transition-colors inline-flex items-center justify-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
            </svg>
            Chiama ora
          </a>
          <button class="bg-white/20 text-white border-2 border-white px-8 py-3 rounded-xl font-semibold hover:bg-white/30 transition-colors">
            Richiedi preventivo
          </button>
        </div>
      </section>

      <!-- Header Concessionario -->
      <div class="bg-white rounded-lg shadow-md p-6 mb-6">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 class="text-3xl font-bold text-gray-900 mb-2">{{ concessionario.nome }}</h1>
            <div class="flex items-center gap-4 text-gray-600">
              <div class="flex items-center gap-2">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
                <span>{{ concessionario.via ? `${concessionario.via}, ` : '' }}{{ concessionario.citta }}, {{ concessionario.provincia }}</span>
              </div>
              <div v-if="concessionario.telefono" class="flex items-center gap-2">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                </svg>
                <span>{{ concessionario.telefono }}</span>
              </div>
            </div>
          </div>
          <!-- Rating -->
          <div v-if="concessionario.rating_medio && concessionario.numero_recensioni > 0" class="flex items-center gap-2">
            <div class="flex items-center gap-0.5">
              <svg 
                v-for="i in 5" 
                :key="i"
                class="w-6 h-6"
                :class="i <= Math.round(concessionario.rating_medio) ? 'text-yellow-400 fill-current' : 'text-gray-300'"
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </div>
            <div>
              <div class="text-lg font-bold text-gray-900">{{ concessionario.rating_medio.toFixed(1) }}</div>
              <div class="text-sm text-gray-600">({{ concessionario.numero_recensioni }} recensioni)</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="border-b border-gray-200 mb-6">
        <nav class="flex space-x-8">
          <button
            @click="activeTab = 'motos'"
            :class="[
              'py-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'motos'
                ? 'border-[#90c149] text-[#90c149]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Moto Nuove
            <span v-if="motosNuove.length > 0" class="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
              {{ motosNuove.length }}
            </span>
          </button>
          <button
            v-if="motoUsate.length > 0"
            @click="activeTab = 'usate'"
            :class="[
              'py-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'usate'
                ? 'border-[#90c149] text-[#90c149]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Moto Usate
            <span class="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
              {{ motoUsate.length }}
            </span>
          </button>
          <button
            v-if="servizi.length > 0"
            @click="activeTab = 'servizi'"
            :class="[
              'py-4 px-1 border-b-2 font-medium text-sm transition-colors',
              activeTab === 'servizi'
                ? 'border-[#90c149] text-[#90c149]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Servizi
            <span class="ml-2 text-xs bg-gray-100 px-2 py-0.5 rounded-full">
              {{ servizi.length }}
            </span>
          </button>
        </nav>
      </div>

      <!-- Filtri (condivisi tra tutte le tab) -->
      <div v-if="activeTab === 'motos'" class="mb-6">
        <MotoFilters 
          :filters="filters" 
          :stats="statsMotos" 
          @update:filters="(newFilters) => { filters = newFilters }"
          @reset="resetFilters"
        />
      </div>

      <!-- Tab Content: Moto Nuove -->
      <div v-if="activeTab === 'motos'">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-900">
            {{ filteredMotosNuove.length }} moto trovate
          </h2>
          <select v-model="sortBy" class="border rounded-lg px-3 py-2">
            <option value="marca">Ordina per Marca</option>
            <option value="prezzo">Ordina per Prezzo</option>
            <option value="cilindrata">Ordina per Cilindrata</option>
          </select>
        </div>

        <!-- Grid Moto Nuove -->
        <div v-if="filteredMotosNuove.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <div 
            v-for="moto in paginatedMotosNuove" 
            :key="moto._id || moto.id"
            class="rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow bg-white cursor-pointer"
            @click="goToMoto(moto)"
          >
            <!-- Immagine -->
            <div class="aspect-square bg-center bg-no-repeat bg-contain relative">
              <img 
                v-if="moto.immagineUrl"
                :src="moto.immagineUrl" 
                :alt="`${moto.marca} ${moto.modello}`"
                class="w-full h-full object-contain"
              />
              <div v-else class="w-full h-full flex items-center justify-center">
                <span class="text-4xl text-gray-400">🏍️</span>
              </div>
            </div>
            
            <!-- Info -->
            <div class="p-6">
              <h3 class="font-bold text-xl text-gray-900 mb-1">
                {{ moto.marca }} {{ moto.modello }}
              </h3>
              <div v-if="moto.allestimento" class="text-sm text-gray-600 mb-2">
                {{ moto.allestimento }}
              </div>
              <div class="text-2xl font-bold text-gray-900 mb-4">
                {{ moto.prezzo ? `€${moto.prezzo.toLocaleString()}` : 'Prezzo su richiesta' }}
              </div>
              
              <!-- Specifiche -->
              <div class="grid grid-cols-2 gap-3 mb-4">
                <div class="text-center p-2 bg-gray-50 rounded-lg">
                  <div class="text-xs text-gray-500 uppercase tracking-wide">Categoria</div>
                  <div class="text-sm font-medium text-gray-900">{{ moto.categoria }}</div>
                </div>
                <div class="text-center p-2 bg-gray-50 rounded-lg">
                  <div class="text-xs text-gray-500 uppercase tracking-wide">Cilindrata</div>
                  <div class="text-sm font-medium text-gray-900">{{ moto.cilindrata }} cc</div>
                </div>
              </div>

              <!-- Checkbox Confronta -->
              <label
                class="mb-4 flex items-center justify-center gap-2 py-2 px-3 border-2 rounded-xl cursor-pointer transition-all"
                :class="[
                  isInCompareMoto(moto) ? 'border-[#90c149] bg-green-50 text-[#90c149]' : 'border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50',
                  !canAddToCompareMoto(moto) && !isInCompareMoto(moto) ? 'opacity-50 cursor-not-allowed' : ''
                ]"
                @click.stop.prevent="onToggleCompareMoto(moto)"
              >
                <span class="inline-flex w-5 h-5 rounded border-2 border-current flex items-center justify-center shrink-0">
                  <svg v-if="isInCompareMoto(moto)" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
                </span>
                <span class="text-sm font-medium">Confronta</span>
              </label>
              
              <button 
                @click.stop="goToMoto(moto)"
                class="w-full bg-[#90c149] text-white py-3 px-4 rounded-xl text-sm font-semibold hover:bg-[#7aa83f] transition-all"
              >
                Vedi Dettagli
              </button>
            </div>
          </div>
        </div>

        <!-- No Results -->
        <div v-else class="text-center py-12">
          <div class="text-6xl mb-4">🔍</div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Nessuna moto trovata</h3>
          <p class="text-gray-600 mb-4">Prova a modificare i filtri di ricerca</p>
          <button 
            @click="resetFilters"
            class="bg-[#90c149] text-white px-6 py-2 rounded-lg hover:bg-[#7aa83f] transition-colors"
          >
            Reset Filtri
          </button>
        </div>

        <!-- Pagination -->
        <div v-if="totalPagesMotos > 1" class="flex justify-center mt-8">
          <nav class="flex space-x-2">
            <button 
              v-for="page in totalPagesMotos" 
              :key="page"
              @click="currentPageMotos = page"
              :class="[
                'px-3 py-2 rounded-md text-sm font-medium',
                currentPageMotos === page 
                  ? 'bg-[#90c149] text-white' 
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              ]"
            >
              {{ page }}
            </button>
          </nav>
        </div>
      </div>

      <!-- Tab Content: Moto Usate -->
      <div v-if="activeTab === 'usate'">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-900">
            {{ filteredMotoUsate.length }} moto usate trovate
          </h2>
        </div>

        <!-- Grid Moto Usate -->
        <div v-if="filteredMotoUsate.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <div 
            v-for="moto in filteredMotoUsate" 
            :key="moto.id"
            class="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
            @click="viewMotoUsata(moto)"
          >
            <!-- Immagine -->
            <div class="h-48 bg-gray-200 relative">
              <img 
                :src="moto.immagineUrl || 'https://via.placeholder.com/300x200?text=' + moto.marca + '+' + moto.modello" 
                :alt="moto.marca + ' ' + moto.modello"
                class="w-full h-full object-cover"
              />
            </div>

            <!-- Contenuto -->
            <div class="p-4">
              <h3 class="text-lg font-semibold text-gray-900 mb-2">
                {{ moto.marca }} {{ moto.modello }}
              </h3>
              
              <div class="space-y-2 text-sm text-gray-600 mb-4">
                <div class="flex justify-between">
                  <span>Anno:</span>
                  <span class="font-medium">{{ moto.anno }}</span>
                </div>
                <div class="flex justify-between">
                  <span>Km:</span>
                  <span class="font-medium">{{ moto.km?.toLocaleString() }}</span>
                </div>
                <div class="flex justify-between">
                  <span>Prezzo:</span>
                  <span class="font-bold text-[#90c149] text-lg">€{{ moto.prezzo?.toLocaleString() }}</span>
                </div>
              </div>

              <button
                @click.stop="viewMotoUsata(moto)"
                class="w-full px-3 py-2 text-sm bg-[#90c149] text-white rounded-md hover:bg-[#7ba83a] transition-colors"
              >
                Vedi Dettagli
              </button>
            </div>
          </div>
        </div>

        <!-- No Results -->
        <div v-else class="text-center py-12">
          <div class="text-6xl mb-4">🔍</div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Nessuna moto usata trovata</h3>
        </div>
      </div>

      <!-- Tab Content: Servizi -->
      <div v-if="activeTab === 'servizi'">
        <div class="flex justify-between items-center mb-6">
          <h2 class="text-2xl font-bold text-gray-900">
            {{ servizi.length }} servizi disponibili
          </h2>
        </div>

        <!-- Grid Servizi -->
        <div v-if="servizi.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div 
            v-for="servizio in servizi" 
            :key="servizio.id"
            class="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border border-gray-100"
            @click="goToServizio(servizio)"
          >
            <!-- Header con gradiente -->
            <div class="h-24 bg-gradient-to-r from-[#90c149] to-[#7ba83a] flex items-center justify-center">
              <span class="text-white font-bold text-lg">{{ servizio.categoria }}</span>
            </div>
            
            <!-- Contenuto -->
            <div class="p-5">
              <div class="flex items-start justify-between mb-3">
                <h3 class="font-bold text-lg text-gray-900 group-hover:text-[#90c149] transition-colors">
                  {{ servizio.nome }}
                </h3>
                <div class="text-2xl">{{ servizio.icona }}</div>
              </div>
              
              <p v-if="servizio.descrizione_breve" class="text-gray-600 text-sm mb-4">
                {{ servizio.descrizione_breve }}
              </p>
              
              <div class="mb-4">
                <div class="text-2xl font-bold text-gray-900">
                  €{{ servizio.prezzo_da }}
                  <span v-if="servizio.prezzo_a" class="text-lg text-gray-500">
                    - €{{ servizio.prezzo_a }}
                  </span>
                </div>
                <div v-if="servizio.durata_minuti" class="text-sm text-gray-500">
                  Durata: {{ servizio.durata_minuti }} min
                </div>
              </div>
              
              <button class="w-full bg-[#90c149] text-white py-3 px-4 rounded-lg hover:bg-[#7ba83a] transition-colors font-medium">
                Vedi Dettagli
              </button>
            </div>
          </div>
        </div>

        <!-- No Results -->
        <div v-else class="text-center py-12">
          <div class="text-6xl mb-4">🔍</div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">Nessun servizio disponibile</h3>
        </div>
      </div>
    </div>

    <!-- CTA Sticky Mobile -->
    <div v-if="concessionario" class="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 md:hidden z-50 shadow-lg safe-area-bottom">
      <div class="flex gap-3">
        <a v-if="concessionario.telefono" :href="`tel:${concessionario.telefono}`" class="flex-1 bg-[#90c149] text-white py-3 rounded-xl font-semibold text-center flex items-center justify-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
          </svg>
          Chiama
        </a>
        <button class="flex-1 border-2 border-[#90c149] text-[#90c149] py-3 rounded-xl font-semibold text-center">
          Preventivo
        </button>
      </div>
    </div>
    <!-- Spacer per CTA sticky mobile -->
    <div v-if="concessionario" class="h-20 md:hidden"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import HeaderMenu from "@/components/HeaderMenu.vue"
import MotoFilters from "@/components/MotoFilters.vue"

definePageMeta({
  layout: false
})

const route = useRoute()
const router = useRouter()

// Nomi dei giorni in italiano
const giorniSettimana = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']
const giorniBrevi = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']

// Funzione per calcolare stato apertura stile Google
const getStatoApertura = computed(() => {
  if (!concessionario.value?.orari_apertura) return null
  
  const orari = concessionario.value.orari_apertura
  const now = new Date()
  const giornoCorrente = now.getDay() // 0=Domenica, 1=Lunedì, ecc.
  const oraCorrente = now.getHours()
  const minutiCorrenti = now.getMinutes()
  const oraCorrenteDecimale = oraCorrente + minutiCorrenti / 60
  
  // Mappatura nomi giorni Google API -> indice
  const mapGiorni: Record<string, number> = {
    'sunday': 0, 'domenica': 0,
    'monday': 1, 'lunedì': 1, 'lunedi': 1,
    'tuesday': 2, 'martedì': 2, 'martedi': 2,
    'wednesday': 3, 'mercoledì': 3, 'mercoledi': 3,
    'thursday': 4, 'giovedì': 4, 'giovedi': 4,
    'friday': 5, 'venerdì': 5, 'venerdi': 5,
    'saturday': 6, 'sabato': 6
  }
  
  // Normalizza orari in formato array [{giorno: 0-6, apertura: '09:00', chiusura: '18:00'}]
  let orariNormalizzati: Array<{giorno: number, apertura: string, chiusura: string}> = []
  
  if (Array.isArray(orari)) {
    // Formato array con oggetti
    orari.forEach((item: any) => {
      if (item && typeof item === 'object') {
        let giornoIdx = -1
        if (item.day !== undefined) giornoIdx = item.day
        else if (item.giorno !== undefined) giornoIdx = typeof item.giorno === 'number' ? item.giorno : mapGiorni[item.giorno?.toLowerCase()] ?? -1
        
        if (giornoIdx >= 0 && giornoIdx <= 6) {
          const apertura = item.open || item.apertura || item.start || '09:00'
          const chiusura = item.close || item.chiusura || item.end || '18:00'
          orariNormalizzati.push({ giorno: giornoIdx, apertura, chiusura })
        }
      }
    })
  } else if (typeof orari === 'object') {
    // Formato oggetto {lunedi: "09:00-18:00", ...}
    Object.entries(orari).forEach(([key, value]) => {
      const giornoIdx = mapGiorni[key.toLowerCase()]
      if (giornoIdx !== undefined && typeof value === 'string') {
        const [apertura, chiusura] = value.split('-').map(s => s.trim())
        if (apertura && chiusura) {
          orariNormalizzati.push({ giorno: giornoIdx, apertura, chiusura })
        }
      }
    })
  }
  
  if (orariNormalizzati.length === 0) return null
  
  // Trova orario di oggi
  const orarioOggi = orariNormalizzati.find(o => o.giorno === giornoCorrente)
  
  // Funzione per convertire "HH:MM" in decimale
  const parseOra = (str: string) => {
    const [h, m] = str.split(':').map(Number)
    return h + (m || 0) / 60
  }
  
  if (orarioOggi) {
    const aperturaOggi = parseOra(orarioOggi.apertura)
    const chiusuraOggi = parseOra(orarioOggi.chiusura)
    
    if (oraCorrenteDecimale >= aperturaOggi && oraCorrenteDecimale < chiusuraOggi) {
      // È aperto
      const chiudeAlle = orarioOggi.chiusura
      return {
        aperto: true,
        testo: `Aperto`,
        dettaglio: `Chiude alle ${chiudeAlle}`,
        colore: 'text-green-600'
      }
    } else if (oraCorrenteDecimale < aperturaOggi) {
      // Chiuso ma apre oggi
      return {
        aperto: false,
        testo: `Chiuso`,
        dettaglio: `Apre alle ${orarioOggi.apertura}`,
        colore: 'text-red-600'
      }
    }
  }
  
  // Chiuso, trova prossimo giorno di apertura
  for (let i = 1; i <= 7; i++) {
    const prossimoGiorno = (giornoCorrente + i) % 7
    const orarioProssimo = orariNormalizzati.find(o => o.giorno === prossimoGiorno)
    if (orarioProssimo) {
      const nomeGiorno = i === 1 ? 'domani' : giorniBrevi[prossimoGiorno]
      return {
        aperto: false,
        testo: `Chiuso`,
        dettaglio: `Apre ${nomeGiorno} alle ${orarioProssimo.apertura}`,
        colore: 'text-red-600'
      }
    }
  }
  
  return null
})

// Orari formattati per visualizzazione completa
const orariFormattati = computed(() => {
  if (!concessionario.value?.orari_apertura) return []
  
  const orari = concessionario.value.orari_apertura
  const result: Array<{giorno: string, orario: string, oggi: boolean}> = []
  
  const now = new Date()
  const giornoCorrente = now.getDay()
  
  const mapGiorni: Record<string, number> = {
    'sunday': 0, 'domenica': 0,
    'monday': 1, 'lunedì': 1, 'lunedi': 1,
    'tuesday': 2, 'martedì': 2, 'martedi': 2,
    'wednesday': 3, 'mercoledì': 3, 'mercoledi': 3,
    'thursday': 4, 'giovedì': 4, 'giovedi': 4,
    'friday': 5, 'venerdì': 5, 'venerdi': 5,
    'saturday': 6, 'sabato': 6
  }
  
  // Crea array per tutti i giorni
  const orariPerGiorno: Record<number, string> = {}
  
  if (Array.isArray(orari)) {
    orari.forEach((item: any) => {
      if (item && typeof item === 'object') {
        let giornoIdx = -1
        if (item.day !== undefined) giornoIdx = item.day
        else if (item.giorno !== undefined) giornoIdx = typeof item.giorno === 'number' ? item.giorno : mapGiorni[item.giorno?.toLowerCase()] ?? -1
        
        if (giornoIdx >= 0 && giornoIdx <= 6) {
          const apertura = item.open || item.apertura || item.start || ''
          const chiusura = item.close || item.chiusura || item.end || ''
          orariPerGiorno[giornoIdx] = `${apertura} - ${chiusura}`
        }
      }
    })
  } else if (typeof orari === 'object') {
    Object.entries(orari).forEach(([key, value]) => {
      const giornoIdx = mapGiorni[key.toLowerCase()]
      if (giornoIdx !== undefined && typeof value === 'string') {
        orariPerGiorno[giornoIdx] = value.includes('-') ? value.replace('-', ' - ') : value
      }
    })
  }
  
  // Genera lista partendo da Lunedì
  for (let i = 1; i <= 7; i++) {
    const giornoIdx = i % 7
    result.push({
      giorno: giorniSettimana[giornoIdx],
      orario: orariPerGiorno[giornoIdx] || 'Chiuso',
      oggi: giornoIdx === giornoCorrente
    })
  }
  
  return result
})

// Funzione per normalizzare slug
function normalizeSlug(str: string): string {
  if (!str) return ''
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// State
const loading = ref(true)
const error = ref<string | null>(null)
const concessionario = ref<any>(null)
const motosNuove = ref<any[]>([])
const motoUsate = ref<any[]>([])
const servizi = ref<any[]>([])
const activeTab = ref('motos')
const showOrari = ref(false)
const showAllFaq = ref(false)

// Filters
const filters = ref({
  categoria: '',
  cilindrata: '',
  marca: '',
  modello: '',
  allestimento: '',
  citta: '' // Disabilitato perché già filtrato per concessionario
})

// Stats per filtri (solo dati del concessionario)
const statsMotos = ref({
  categorie: [],
  cilindrate: [],
  marche: [],
  modelli: [],
  allestimenti: [],
  provincia: [],
  citta: []
})

// Pagination
const currentPageMotos = ref(1)
const itemsPerPage = 12
const sortBy = ref('marca')

// Computed
const filteredMotosNuove = computed(() => {
  let filtered = [...motosNuove.value]
  
  if (filters.value.categoria) {
    filtered = filtered.filter(m => m.categoria === filters.value.categoria)
  }
  if (filters.value.cilindrata) {
    filtered = filtered.filter(m => {
      const cilindrataNormalizzata = normalizeCilindrata(m.cilindrata, m.modello)
      return cilindrataNormalizzata === parseInt(filters.value.cilindrata)
    })
  }
  if (filters.value.marca) {
    filtered = filtered.filter(m => m.marca === filters.value.marca)
  }
  if (filters.value.modello) {
    filtered = filtered.filter(m => m.modello === filters.value.modello)
  }
  if (filters.value.allestimento) {
    filtered = filtered.filter(m => m.allestimento === filters.value.allestimento)
  }
  
  // Sort
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'prezzo':
        return (a.prezzo || 0) - (b.prezzo || 0)
      case 'cilindrata':
        return (a.cilindrata || 0) - (b.cilindrata || 0)
      default:
        return a.marca.localeCompare(b.marca)
    }
  })
  
  return filtered
})

const filteredMotoUsate = computed(() => {
  return motoUsate.value // Per ora senza filtri, si possono aggiungere dopo
})

const totalPagesMotos = computed(() => {
  return Math.ceil(filteredMotosNuove.value.length / itemsPerPage)
})

const paginatedMotosNuove = computed(() => {
  const start = (currentPageMotos.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredMotosNuove.value.slice(start, end)
})

const heroImages = computed(() => {
  if (!concessionario.value?.foto_urls) return []
  return concessionario.value.foto_urls.filter(Boolean)
})

const testimonials = computed(() => {
  if (!concessionario.value?.testimonials) return []
  return concessionario.value.testimonials.filter((rec: any) => rec?.content || rec?.author)
})

const marchiLoghi = computed(() => {
  if (!concessionario.value?.marchi_loghi) return []
  return concessionario.value.marchi_loghi
})

// SEO Meta Tags
const seoTitle = computed(() => {
  if (!concessionario.value) return 'Concessionario Moto | ProntoMoto'
  return `${concessionario.value.nome} - Concessionario Moto ${concessionario.value.citta} | ProntoMoto`
})

const seoDescription = computed(() => {
  if (!concessionario.value) return 'Trova il tuo concessionario moto di fiducia su ProntoMoto'
  const marchi = marchiLoghi.value.length > 0 
    ? `. Concessionario ufficiale ${marchiLoghi.value.slice(0, 3).map(m => m.name).join(', ')}`
    : ''
  const rating = concessionario.value.rating_medio 
    ? `. Valutazione ${concessionario.value.rating_medio}/5 (${concessionario.value.numero_recensioni} recensioni)`
    : ''
  return `${concessionario.value.nome} a ${concessionario.value.citta} (${concessionario.value.provincia}). Moto nuove, usate, officina e assistenza${marchi}${rating}. Preventivi e test ride gratuiti.`
})

// Schema.org JSON-LD per SEO
const schemaOrg = computed(() => {
  if (!concessionario.value) return null
  
  const schema: any = {
    '@context': 'https://schema.org',
    '@type': 'MotorcycleDealer',
    'name': concessionario.value.nome,
    'description': seoDescription.value,
    'url': `https://prontomoto.it/concessionario/${concessionario.value.slug}`,
    'address': {
      '@type': 'PostalAddress',
      'streetAddress': concessionario.value.via || '',
      'addressLocality': concessionario.value.citta,
      'addressRegion': concessionario.value.provincia,
      'addressCountry': 'IT'
    }
  }
  
  if (concessionario.value.telefono) {
    schema.telephone = concessionario.value.telefono
  }
  
  if (concessionario.value.sito_web) {
    schema.sameAs = [concessionario.value.sito_web]
  }
  
  if (concessionario.value.rating_medio && concessionario.value.numero_recensioni) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      'ratingValue': concessionario.value.rating_medio,
      'reviewCount': concessionario.value.numero_recensioni,
      'bestRating': 5,
      'worstRating': 1
    }
  }
  
  if (heroImages.value.length > 0) {
    schema.image = heroImages.value[0]
  }
  
  if (concessionario.value.coordinate_lat && concessionario.value.coordinate_lng) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      'latitude': concessionario.value.coordinate_lat,
      'longitude': concessionario.value.coordinate_lng
    }
  }
  
  // Orari di apertura
  if (orariFormattati.value.length > 0) {
    const dayMapping: Record<string, string> = {
      'Lunedì': 'Monday',
      'Martedì': 'Tuesday',
      'Mercoledì': 'Wednesday',
      'Giovedì': 'Thursday',
      'Venerdì': 'Friday',
      'Sabato': 'Saturday',
      'Domenica': 'Sunday'
    }
    schema.openingHoursSpecification = orariFormattati.value
      .filter(o => o.orario !== 'Chiuso')
      .map(o => {
        const [open, close] = o.orario.split(' - ').map(s => s.trim())
        return {
          '@type': 'OpeningHoursSpecification',
          'dayOfWeek': dayMapping[o.giorno] || o.giorno,
          'opens': open,
          'closes': close
        }
      })
  }
  
  return schema
})

// Applica meta SEO
watch(() => concessionario.value, (newVal) => {
  if (newVal) {
    useHead({
      title: seoTitle.value,
      meta: [
        { name: 'description', content: seoDescription.value },
        { property: 'og:title', content: seoTitle.value },
        { property: 'og:description', content: seoDescription.value },
        { property: 'og:type', content: 'business.business' },
        { property: 'og:url', content: `https://prontomoto.it/concessionario/${newVal.slug}` },
        { property: 'og:image', content: heroImages.value[0] || 'https://prontomoto.it/og-image.jpg' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: seoTitle.value },
        { name: 'twitter:description', content: seoDescription.value },
        { name: 'geo.region', content: `IT-${newVal.provincia}` },
        { name: 'geo.placename', content: newVal.citta },
      ],
      script: schemaOrg.value ? [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(schemaOrg.value)
        }
      ] : []
    })
  }
}, { immediate: true })

// Methods
const normalizeCilindrata = (cilindrata: number, modello: string = '') => {
  if (!cilindrata && !modello) return null
  
  if (modello) {
    const modelloStr = modello.toString()
    const numeroNelModello = modelloStr.match(/\d+/)
    if (numeroNelModello) {
      const numero = parseInt(numeroNelModello[0])
      if (numero >= 50 && numero <= 2000) {
        return numero
      }
    }
  }
  
  const cc = parseInt(cilindrata?.toString() || '0')
  if (!cc) return null
  
  if (cc >= 120 && cc <= 130) return 125
  if (cc >= 150 && cc <= 160) return 150
  if (cc >= 200 && cc <= 250) return 250
  if (cc >= 300 && cc <= 350) return 300
  if (cc >= 400 && cc <= 450) return 400
  if (cc >= 500 && cc <= 550) return 500
  if (cc >= 600 && cc <= 650) return 600
  if (cc >= 700 && cc <= 750) return 700
  if (cc >= 800 && cc <= 850) return 800
  if (cc >= 900 && cc <= 950) return 900
  if (cc >= 1000 && cc <= 1100) return 1000
  if (cc >= 1200 && cc <= 1300) return 1200
  
  return cc
}

const calculateStats = () => {
  const categories: Record<string, number> = {}
  const cilindrate: Record<string, number> = {}
  const marche: Record<string, number> = {}
  const modelli: Record<string, number> = {}
  const allestimenti: Record<string, number> = {}
  
  motosNuove.value.forEach(moto => {
    if (moto.categoria) {
      categories[moto.categoria] = (categories[moto.categoria] || 0) + 1
    }
    
    const cilindrataNormalizzata = normalizeCilindrata(moto.cilindrata, moto.modello)
    if (cilindrataNormalizzata) {
      cilindrate[cilindrataNormalizzata] = (cilindrate[cilindrataNormalizzata] || 0) + 1
    }
    
    if (moto.marca) {
      marche[moto.marca] = (marche[moto.marca] || 0) + 1
    }
    
    if (moto.modello) {
      modelli[moto.modello] = (modelli[moto.modello] || 0) + 1
    }
    
    if (moto.allestimento) {
      allestimenti[moto.allestimento] = (allestimenti[moto.allestimento] || 0) + 1
    }
  })
  
  statsMotos.value = {
    categorie: Object.entries(categories).map(([name, count]) => ({ name, count })),
    cilindrate: Object.entries(cilindrate).map(([value, count]) => ({ value: parseInt(value), count })),
    marche: Object.entries(marche).map(([name, count]) => ({ name, count })),
    modelli: Object.entries(modelli).map(([name, count]) => ({ name, count })),
    allestimenti: Object.entries(allestimenti).map(([name, count]) => ({ name, count })),
    provincia: [], // Non necessario per questa pagina (filtro già per concessionario)
    citta: [] // Non necessario per questa pagina
  }
}

const resetFilters = () => {
  filters.value = {
    categoria: '',
    cilindrata: '',
    marca: '',
    modello: '',
    allestimento: '',
    citta: ''
  }
  currentPageMotos.value = 1
}

const { toggleCompare, isInCompare, canAddMore } = useCompareMotos()
const getMotoKey = (moto: any) => String(moto?._id || moto?.id || '')
const isInCompareMoto = (moto: any) => isInCompare(getMotoKey(moto))
const canAddToCompareMoto = (moto: any) => isInCompareMoto(moto) || canAddMore()
const onToggleCompareMoto = (moto: any) => {
  const id = getMotoKey(moto)
  if (!id || (!canAddToCompareMoto(moto) && !isInCompareMoto(moto))) return
  toggleCompare(id)
}

const goToMoto = (moto: any) => {
  const categoria = moto.categoria?.toLowerCase().replace(/\s+/g, '-') || 'moto'
  const marca = moto.marca?.toLowerCase().replace(/\s+/g, '-') || ''
  const modello = moto.modello?.toLowerCase().replace(/\s+/g, '-') || ''
  const slug = `${marca}-${modello}`
  navigateTo(`/${categoria}/${slug}`)
}

const viewMotoUsata = (moto: any) => {
  navigateTo(`/moto-usate/${moto.id}`)
}

const goToServizio = (servizio: any) => {
  navigateTo(`/servizi/${servizio.slug}`)
}

// Load data
onMounted(async () => {
  try {
    // Ripristina la città selezionata dalla pagina precedente
    if (typeof window !== 'undefined') {
      try {
        const savedFilters = sessionStorage.getItem('filters')
        if (savedFilters) {
          const parsed = JSON.parse(savedFilters)
          const savedCitta = (parsed?.citta || '').toString().trim()
          if (savedCitta) {
            filters.value.citta = savedCitta
          }
        }
      } catch (e) {
        console.error('Errore nel ripristino della città:', e)
      }
      if (!filters.value.citta) {
        const savedCitta = localStorage.getItem('selectedCitta')
        if (savedCitta) {
          filters.value.citta = savedCitta
        }
      }
      if (!filters.value.citta) {
        const legacyProvincia = localStorage.getItem('selectedProvincia')
        if (legacyProvincia) {
          filters.value.citta = legacyProvincia
        }
      }
    }

    const slugOrId = route.params.slug as string
    
    // Carica info concessionario (l'API accetta sia slug che ID)
    const concessionarioData = await $fetch(`/api/concessionario/${slugOrId}`)
    concessionario.value = concessionarioData
    
    // Se l'URL non corrisponde allo slug corretto, reindirizza
    if (concessionarioData.slug && concessionarioData.slug !== slugOrId) {
      await navigateTo(`/concessionario/${concessionarioData.slug}`, { replace: true })
      return
    }
    
    const concessionarioId = concessionarioData.id
    
    const [motosRes, motoUsateRes, serviziRes] = await Promise.allSettled([
      $fetch(`/api/concessionario/${slugOrId}/motos`),
      $fetch(`/api/concessionario/${slugOrId}/moto-usate`),
      $fetch(`/api/concessionario/${slugOrId}/servizi`)
    ])

    // Popola i dati del concessionario nelle moto
    if (motosRes.status === 'fulfilled') {
      const motosData = motosRes.value as any[]
      motosNuove.value = motosData.map((m: any) => ({
        ...m,
        concessionari: [{
          id: concessionarioId,
          _id: concessionarioId,
          nome: concessionarioData.nome,
          citta: concessionarioData.citta,
          provincia: concessionarioData.provincia
        }]
      }))
    } else {
      console.warn('Nessuna moto nuova trovata:', motosRes.reason)
      motosNuove.value = []
    }

    // Carica moto usate
    if (motoUsateRes.status === 'fulfilled') {
      motoUsate.value = (motoUsateRes.value as any[]) || []
    } else {
      console.warn('Nessuna moto usata trovata:', motoUsateRes.reason)
      motoUsate.value = []
    }

    // Carica servizi
    if (serviziRes.status === 'fulfilled') {
      servizi.value = (serviziRes.value as any[]) || []
    } else {
      console.warn('Nessun servizio trovato:', serviziRes.reason)
      servizi.value = []
    }
    
    calculateStats()
    
  } catch (e: any) {
    console.error('Errore caricamento dati:', e)
    error.value = e.statusMessage || 'Errore nel caricamento dei dati'
  } finally {
    loading.value = false
  }
})

// Watch filters
watch(filters, () => {
  currentPageMotos.value = 1
  calculateStats()
}, { deep: true })
</script>









