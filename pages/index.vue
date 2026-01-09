<template>
  <div class="min-h-screen w-full bg-white font-sans text-black flex flex-col">
    <!-- Header Menu -->
    <HeaderMenu />
    
    
    <!-- Main Content -->
    <div class="w-full px-5 py-4 flex-grow">
      <div class="w-full">
        
        <!-- Filtri -->
        <div ref="filtersSection" class="px-4 py-4">
          <MotoFilters 
            :filters="filters" 
            :stats="stats" 
            @update:filters="(newFilters) => { filters = newFilters }"
            @reset="resetFilters"
          />
      </div>

        <!-- Loading State with Skeleton -->
        <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <div v-for="i in 12" :key="i" class="rounded-2xl shadow-md overflow-hidden bg-white animate-pulse">
            <div class="aspect-square bg-gray-200"></div>
            <div class="p-6">
              <div class="h-6 bg-gray-200 rounded mb-2"></div>
              <div class="h-4 bg-gray-200 rounded mb-4 w-2/3"></div>
              <div class="h-8 bg-gray-200 rounded mb-4"></div>
              <div class="grid grid-cols-2 gap-3 mb-4">
                <div class="h-16 bg-gray-200 rounded"></div>
                <div class="h-16 bg-gray-200 rounded"></div>
              </div>
              <div class="h-10 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
          
        <!-- Results -->
        <div v-else>
          <!-- Results Header -->
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-900">
              {{ filteredMotos.length }} moto di {{ totalMotos || filteredMotos.length }} moto
            </h2>
            <div class="flex items-center space-x-4">
              <select v-model="sortBy" class="border rounded-lg px-3 py-2">
                <option value="marca">Ordina per Marca</option>
                <option value="prezzo">Ordina per Prezzo</option>
                <option value="cilindrata">Ordina per Cilindrata</option>
              </select>
            </div>
          </div>
            
          <!-- Moto Grid -->
          <div v-if="filteredMotos.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <div 
              v-for="moto in paginatedMotos" 
              :key="moto._id"
              :data-moto-id="moto._id || moto.id"
              :class="[
                'rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow',
                cittaSelezionata && moto.concessionari?.some(c => c.citta === cittaSelezionata) 
                  ? 'bg-green-50 border-2 border-[#90c149]' 
                  : 'bg-white'
              ]"
            >
              <!-- Immagine con logo sopra -->
              <div class="relative">
                <!-- Logo sopra l'immagine -->
                <div class="absolute top-4 left-4 right-4 z-10 flex justify-center">
                  <img 
                    v-if="moto.marca === 'Benelli'"
                    src="https://www.gemotors.it/wp-content/uploads/2025/03/benelli-seeklogo-768x243.png" 
                    :alt="`Logo ${moto.marca}`"
                    class="h-8"
                  />
                </div>
                
              <!-- Immagine -->
              <div 
                  class="aspect-square cursor-pointer bg-center bg-no-repeat bg-contain relative" 
                @click="goToMoto(moto)"
              >
                
                <!-- Immagine con tag img -->
                <img 
                  v-if="getCardImage(moto)"
                  :src="getCardImage(moto)" 
                  :alt="`${moto.marca} ${moto.modello}`"
                  class="w-full h-full object-contain"
                  loading="lazy"
                  decoding="async"
                  @error="console.log('Errore caricamento immagine:', moto.immagineUrl)"
                />
                
                <div v-else class="w-full h-full flex items-center justify-center">
                  <span class="text-4xl text-gray-400">🏍️</span>
                </div>

                <!-- Frecce gallery (lazy on-demand) -->
                <button
                  v-if="getMotoImages(moto).length > 1"
                  type="button"
                  class="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors flex items-center justify-center"
                  @click.stop.prevent="prevCardImage(moto)"
                  aria-label="Immagine precedente"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                  </svg>
                </button>
                <button
                  v-if="getMotoImages(moto).length > 1"
                  type="button"
                  class="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors flex items-center justify-center"
                  @click.stop.prevent="nextCardImage(moto)"
                  aria-label="Immagine successiva"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                  </svg>
                </button>
                </div>
              </div>
              
              <!-- Info sotto l'immagine -->
              <div class="p-6">
                <!-- Header con titolo e prezzo -->
                <div class="mb-4">
                  <h3 class="font-bold text-xl text-gray-900 mb-1">
                  {{ moto.marca }} {{ moto.modello }}
                </h3>
                
                <div v-if="moto.allestimento" class="text-sm text-gray-600 mb-2">
                  {{ moto.allestimento }}
                </div>
                
                  <div class="text-2xl font-bold text-gray-900">
                    {{ moto.prezzo ? `€${moto.prezzo.toLocaleString()}` : 'Prezzo su richiesta' }}
                  </div>
                </div>
                
                <!-- Specifiche tecniche -->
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
                
                <!-- Badge disponibilità città -->
                <div v-if="cittaSelezionata && moto.concessionari?.some(c => c.citta === cittaSelezionata)" class="mb-3">
                  <div class="inline-flex items-center gap-2 px-3 py-1 bg-[#90c149] text-white rounded-full text-xs font-medium">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Disponibile a {{ cittaSelezionata }}
                  </div>
                </div>
                
                <!-- Disponibilità e colori -->
                <div class="mb-4">
                  <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                      <svg class="w-4 h-4 text-[#90c149]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                      </svg>
                      <span class="text-sm font-medium text-gray-900">
                        <template v-if="cittaSelezionata">
                          Disponibile a {{ cittaSelezionata }}
                        </template>
                        <template v-else>
                          Disponibile in Italia
                        </template>
                      </span>
                    </div>
                    <div class="flex items-center gap-1">
                      <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                      </svg>
                      <span class="text-sm text-gray-600">
                        <template v-if="cittaSelezionata">
                          {{ getConcessionariInCitta(moto, cittaSelezionata) }} venditori
                        </template>
                        <template v-else>
                          {{ moto.concessionari?.length || 0 }} concessionari
                        </template>
                      </span>
                    </div>
                  </div>
                  
                  <!-- Colori Disponibili -->
                  <div v-if="moto.colori && moto.colori.length > 0" class="mt-3">
                    <div class="flex items-center gap-2 mb-2">
                      <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z"></path>
                      </svg>
                      <span class="text-xs text-gray-500 uppercase tracking-wide">Colori disponibili</span>
                    </div>
                    <div class="flex flex-wrap gap-1">
                      <span 
                        v-for="(colore, index) in moto.colori.slice(0, 3)" 
                        :key="index"
                        class="px-2 py-1 bg-gray-100 rounded-full text-xs text-gray-700 font-medium"
                      >
                        {{ colore }}
                  </span>
                      <span v-if="moto.colori.length > 3" class="px-2 py-1 bg-gray-100 rounded-full text-xs text-gray-700 font-medium">
                        +{{ moto.colori.length - 3 }}
                </span>
                    </div>
                  </div>
                </div>
                
                <!-- CTA Vedi Dettagli -->
                <button 
                  @click="goToMoto(moto)"
                  class="w-full bg-[#90c149] text-white py-3 px-4 rounded-xl text-sm font-semibold hover:bg-[#7aa83f] transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Vedi Dettagli
                </button>
              </div>
              </div>
            </div>
            
          <!-- No Results -->
          <div v-else-if="!loading" class="text-center py-12">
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
            
          <!-- Paginazione Intelligente -->
          <div v-if="totalPages > 1" class="flex justify-center mt-8">
            <nav class="flex items-center space-x-2">
              <button 
                @click="goToPage(currentPage - 1)"
                :disabled="currentPage === 1"
                class="px-3 py-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
                </svg>
              </button>
              
              <button 
                v-for="page in visiblePages" 
                :key="page"
                @click="page !== '...' && goToPage(page)"
                :disabled="page === '...'"
                :class="[
                  'px-3 py-2 rounded-lg text-sm font-medium',
                  page === currentPage 
                    ? 'bg-[#90c149] text-white' 
                    : page === '...'
                    ? 'text-gray-400 cursor-default'
                    : 'text-gray-700 hover:bg-gray-100'
                ]"
              >
                {{ page }}
              </button>
              
              <button 
                @click="goToPage(currentPage + 1)"
                :disabled="currentPage === totalPages"
                class="px-3 py-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
              </button>
            </nav>
          </div>
        </div>
    </div>
    </div>
    
    <!-- Footer -->
    <FooterMenu />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'

// Meta
definePageMeta({
  layout: false
})


// Data
const motos = ref([])
const loading = ref(true)
const currentPage = ref(1)
const itemsPerPage = 12
const sortBy = ref('marca')
const filtersSection = ref(null)
const totalMotos = ref(0) // Totale moto dal server

// Card gallery state (per-moto)
const cardImageIndexById = ref({})

const getMotoKey = (moto) => {
  return String(moto?._id || moto?.id || '')
}

const getMotoImages = (moto) => {
  const imgs = []
  if (moto?.immagineUrl) imgs.push(moto.immagineUrl)
  if (Array.isArray(moto?.immaginiGallery)) imgs.push(...moto.immaginiGallery)
  // Unique + valid
  return Array.from(new Set(imgs.filter(Boolean)))
}

const getCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (!imgs.length) return ''
  const idx = cardImageIndexById.value[key] ?? 0
  const safeIdx = Math.max(0, Math.min(idx, imgs.length - 1))
  if (safeIdx !== idx) cardImageIndexById.value[key] = safeIdx
  return imgs[safeIdx]
}

const prevCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (imgs.length <= 1) return
  const idx = cardImageIndexById.value[key] ?? 0
  cardImageIndexById.value[key] = (idx - 1 + imgs.length) % imgs.length
}

const nextCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (imgs.length <= 1) return
  const idx = cardImageIndexById.value[key] ?? 0
  cardImageIndexById.value[key] = (idx + 1) % imgs.length
}


// Filters
const filters = ref({
  categoria: '',
  cilindrata: '',
  marca: '',
  modello: '',
  allestimento: '',
  citta: ''
})

// Evita side-effects (watch filtri) durante il ripristino stato quando si rientra dal modal
const isRestoringFromModal = ref(false)

// Carica i filtri salvati all'avvio (quando si torna dal modal)
onMounted(async () => {
  isRestoringFromModal.value = true
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H2',location:'pages/index.vue:onMounted',message:'mounted_start',data:{savedMotoId:typeof window!=='undefined'?sessionStorage.getItem('selectedMotoId'):null,savedScroll:typeof window!=='undefined'?sessionStorage.getItem('scrollPosition'):null,hasSavedFilters:typeof window!=='undefined'?!!sessionStorage.getItem('filters'):null,scrollYNow:typeof window!=='undefined'?window.scrollY:null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion

  // Ripristina anche la pagina della lista (fondamentale quando sei in fondo/paginazione)
  const savedListPageRaw = typeof window !== 'undefined' ? sessionStorage.getItem('selectedListPage') : null
  const savedListPage = savedListPageRaw ? parseInt(savedListPageRaw, 10) : NaN
  if (Number.isFinite(savedListPage) && savedListPage > 0) {
    const prevPage = currentPage.value
    currentPage.value = savedListPage
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H5',location:'pages/index.vue:onMounted',message:'restored_list_page',data:{prevPage,restoredPage:currentPage.value},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
  }

  // Prima prova a caricare tutti i filtri dal sessionStorage
  const savedFilters = sessionStorage.getItem('filters')
  if (savedFilters) {
    try {
      const parsed = JSON.parse(savedFilters)
      // Ripristina tutti i filtri salvati
      filters.value = { ...filters.value, ...parsed }
      console.log('✅ Filtri ripristinati dal sessionStorage:', parsed)
    } catch (e) {
      console.error('❌ Errore nel parsing dei filtri salvati:', e)
    }
  }
  
  // Fallback: carica solo la città dal localStorage (per compatibilità)
  const savedCity = localStorage.getItem('selectedCity')
  if (savedCity && !filters.value.citta) {
    filters.value.citta = savedCity
  }
  
  await loadMotos()
  await loadStats()

  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H2',location:'pages/index.vue:onMounted',message:'after_data_loaded',data:{motosLen:Array.isArray(motos.value)?motos.value.length:null,totalMotos:totalMotos.value,serverTotalPages:serverTotalPages.value,currentPage:currentPage.value,scrollYNow:typeof window!=='undefined'?window.scrollY:null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  
  // Ripristina la posizione di scroll DOPO che i dati sono caricati
  await nextTick()
  
  const savedMotoId = sessionStorage.getItem('selectedMotoId')
  const savedScrollPosition = sessionStorage.getItem('scrollPosition')

  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H4',location:'pages/index.vue:onMounted',message:'restore_attempt',data:{savedMotoId: savedMotoId || null, savedScrollPosition: savedScrollPosition || null, scrollYNow: typeof window!=='undefined'?window.scrollY:null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  
  if (savedMotoId || savedScrollPosition) {
    // Prova prima a scrollare alla card della moto selezionata (più preciso)
    if (savedMotoId) {
      const motoElement = document.querySelector(`[data-moto-id="${savedMotoId}"]`)
      const savedRectTopStr = sessionStorage.getItem('selectedMotoRectTop')
      const savedRectTop = savedRectTopStr != null ? Number(savedRectTopStr) : NaN
      if (motoElement && Number.isFinite(savedRectTop)) {
        let adjustAttempts = 0

        // Scrolla alla card della moto con un offset per centrarla meglio
        const elementTop = motoElement.getBoundingClientRect().top + window.scrollY
        // Offset = rectTop salvato al click (così torni allo stesso pixel rispetto alla card)
        const offset = savedRectTop
        const targetTop = elementTop - offset
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H1',location:'pages/index.vue:onMounted',message:'scroll_to_card_before',data:{savedMotoId,offset,elementTop,targetTop,scrollYBefore:window.scrollY,rectTopBefore:motoElement.getBoundingClientRect().top},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        window.scrollTo({ top: targetTop, behavior: 'auto' })
        // #region agent log
        requestAnimationFrame(() => {
          fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H1',location:'pages/index.vue:onMounted',message:'scroll_to_card_after',data:{savedMotoId,targetTop,scrollYAfter:window.scrollY,rectTopAfter:motoElement.getBoundingClientRect().top},timestamp:Date.now()})}).catch(()=>{});
          // #region agent log
          if (typeof document !== 'undefined') {
            const docH = document.documentElement?.scrollHeight || null
            const innerH = window.innerHeight || null
            const maxScroll = (docH != null && innerH != null) ? Math.max(0, docH - innerH) : null
            const distToBottom = (maxScroll != null) ? (maxScroll - window.scrollY) : null
            fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H5',location:'pages/index.vue:onMounted',message:'after_metrics',data:{savedMotoId,docH,innerH,maxScroll,scrollY:window.scrollY,distToBottom,rectTop:motoElement.getBoundingClientRect().top},timestamp:Date.now()})}).catch(()=>{});
          }
          // #endregion
          
          // Se c'è un piccolo layout shift, correggi senza timeout (massimo 3 frame)
          const rectTopAfter = motoElement.getBoundingClientRect().top
          const delta = rectTopAfter - offset
          if (Math.abs(delta) > 1 && adjustAttempts < 3) {
            adjustAttempts += 1
            window.scrollTo({ top: window.scrollY + delta, behavior: 'auto' })
          }
        })
        // #endregion
        console.log('✅ Scroll ripristinato alla moto:', savedMotoId)
        sessionStorage.removeItem('scrollPosition')
        sessionStorage.removeItem('selectedMotoId')
        sessionStorage.removeItem('selectedMotoRectTop')
        sessionStorage.removeItem('selectedListPage')
        isRestoringFromModal.value = false
        return
      }
    }
    
    // Fallback: usa la posizione di scroll salvata
    if (savedScrollPosition) {
      const scrollY = parseInt(savedScrollPosition, 10)
      // Usa requestAnimationFrame per assicurarsi che il DOM sia completamente renderizzato
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: 'auto' })
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H4',location:'pages/index.vue:onMounted',message:'scroll_to_savedY_after',data:{scrollYTarget:scrollY,scrollYAfter:window.scrollY},timestamp:Date.now()})}).catch(()=>{});
        // #endregion
        console.log('✅ Scroll ripristinato alla posizione:', scrollY)
        sessionStorage.removeItem('scrollPosition')
        sessionStorage.removeItem('selectedMotoId')
        sessionStorage.removeItem('selectedMotoRectTop')
        sessionStorage.removeItem('selectedListPage')
      })
    }
  }

  isRestoringFromModal.value = false
})

// Stats for filters
const stats = ref({
  categorie: [],
  cilindrate: [],
  marche: [],
  modelli: [],
  allestimenti: [],
  citta: []
})


// Computed
const cittaSelezionata = computed(() => {
  return filters.value.citta
})

const filteredMotos = computed(() => {
  let filtered = [...motos.value]
  
  // Apply filters
  if (filters.value.categoria) {
    filtered = filtered.filter(moto => moto.categoria === filters.value.categoria)
  }
  if (filters.value.cilindrata) {
    filtered = filtered.filter(moto => {
      const motoCilindrataNormalizzata = normalizeCilindrata(moto.cilindrata, moto.modello)
      return motoCilindrataNormalizzata === parseInt(filters.value.cilindrata)
    })
  }
  if (filters.value.marca) {
    filtered = filtered.filter(moto => moto.marca === filters.value.marca)
  }
  if (filters.value.modello) {
    filtered = filtered.filter(moto => moto.modello === filters.value.modello)
  }
  if (filters.value.allestimento) {
    filtered = filtered.filter(moto => moto.allestimento === filters.value.allestimento)
  }
  if (filters.value.citta) {
    const cittaFiltro = filters.value.citta.trim().toLowerCase()
    filtered = filtered.filter(moto => {
      // Se non abbiamo dati di concessionari, non escludiamo la moto
      if (!moto.concessionari || moto.concessionari.length === 0) return true
      return moto.concessionari.some(c => (c.citta || '').trim().toLowerCase() === cittaFiltro)
    })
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

// Usa totalPages dal server se disponibile, altrimenti calcola dal client
const totalPages = computed(() => {
  // Se abbiamo un totale dal server, usalo
  if (serverTotalPages.value > 0) {
    return serverTotalPages.value
  }
  // Altrimenti calcola dal client
  return Math.ceil(filteredMotos.value.length / itemsPerPage)
})

const serverTotalPages = ref(0)

// Usa direttamente i dati dal server (già paginati)
const paginatedMotos = computed(() => {
  // Se usiamo paginazione lato server, restituisci direttamente le moto caricate
  // Altrimenti usa la paginazione lato client
  if (serverTotalPages.value > 0) {
    return filteredMotos.value
  }
  // Fallback: paginazione lato client
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredMotos.value.slice(start, end)
})

const visiblePages = computed(() => {
  const pages = []
  const total = totalPages.value
  const current = currentPage.value
  
  if (total <= 7) {
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
  } else {
    if (current <= 4) {
      for (let i = 1; i <= 5; i++) pages.push(i)
      pages.push('...')
      pages.push(total)
    } else if (current >= total - 3) {
      pages.push(1)
      pages.push('...')
      for (let i = total - 4; i <= total; i++) pages.push(i)
    } else {
      pages.push(1)
      pages.push('...')
      for (let i = current - 1; i <= current + 1; i++) pages.push(i)
      pages.push('...')
      pages.push(total)
    }
  }
  
  return pages
})

// Methods
const goToMoto = (moto) => {
  const motoId = String(moto?._id || moto?.id || '')
  const scrollYNow = (typeof window !== 'undefined') ? window.scrollY : null
  let cardRectTop = null
  if (typeof document !== 'undefined' && motoId) {
    const el = document.querySelector(`[data-moto-id="${motoId}"]`)
    cardRectTop = el ? el.getBoundingClientRect().top : null
  }
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H1',location:'pages/index.vue:goToMoto',message:'click_open_modal',data:{motoId,scrollYNow,cardRectTop,currentPage:currentPage.value,totalPages:totalPages.value,hasSavedScroll:typeof window!=='undefined'?!!sessionStorage.getItem('scrollPosition'):null},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  // #region agent log
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const docH = document.documentElement?.scrollHeight || null
    const innerH = window.innerHeight || null
    const maxScroll = (docH != null && innerH != null) ? Math.max(0, docH - innerH) : null
    const distToBottom = (maxScroll != null) ? (maxScroll - window.scrollY) : null
    fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H5',location:'pages/index.vue:goToMoto',message:'click_metrics',data:{motoId,docH,innerH,maxScroll,scrollY:window.scrollY,distToBottom},timestamp:Date.now()})}).catch(()=>{});
  }
  // #endregion

  // Crea URL basato su categoria e marca-modello
  const categoria = moto.categoria?.toLowerCase().replace(/\s+/g, '-') || 'moto'
  const marca = moto.marca?.toLowerCase().replace(/\s+/g, '-') || ''
  const modello = moto.modello?.toLowerCase().replace(/\s+/g, '-') || ''
  const slug = `${marca}-${modello}`
  
  // Salva TUTTI i filtri nel sessionStorage prima di aprire il modal
  sessionStorage.setItem('filters', JSON.stringify(filters.value))
  
  // Salva la posizione di scroll PRIMA di navigare al modal
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('scrollPosition', window.scrollY.toString())
    sessionStorage.setItem('selectedMotoId', moto._id || moto.id)
    sessionStorage.setItem('selectedListPage', String(currentPage.value))
    if (typeof cardRectTop === 'number' && Number.isFinite(cardRectTop)) {
      sessionStorage.setItem('selectedMotoRectTop', String(cardRectTop))
    }
  }
  
  // Salva anche la città selezionata nel localStorage (per compatibilità)
  if (filters.value.citta) {
    localStorage.setItem('selectedCity', filters.value.citta)
  } else {
    localStorage.removeItem('selectedCity')
  }

  // Naviga alla pagina moto con modal aperto (?modal=true)
  navigateTo(`/${categoria}/${slug}?modal=true`)
}

const getConcessionariInCitta = (moto, citta) => {
  if (!moto.concessionari) return 0
  return moto.concessionari.filter(concessionario => 
    concessionario.citta.toLowerCase() === citta.toLowerCase()
  ).length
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
  currentPage.value = 1
  // Evita doppie chiamate: il watch sui filtri ricarica moto + stats
}

const scrollToFilters = () => {
  if (filtersSection.value) {
    filtersSection.value.scrollIntoView({ behavior: 'smooth' })
  }
}


// Funzione per normalizzare le cilindrate (raggruppa 124 in 125, etc.)
const normalizeCilindrata = (cilindrata, modello = '') => {
  if (!cilindrata && !modello) return null
  
  // Prima controlla se nel modello c'è un numero
  if (modello) {
    const modelloStr = modello.toString()
    const numeroNelModello = modelloStr.match(/\d+/)
    if (numeroNelModello) {
      const numero = parseInt(numeroNelModello[0])
      // Se il numero è una cilindrata valida, usalo
      if (numero >= 50 && numero <= 2000) {
        return numero
      }
    }
  }
  
  // Se non c'è nel modello, usa la cilindrata numerica
  const cc = parseInt(cilindrata)
  if (!cc) return null
  
  // Raggruppa cilindrate simili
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
  const categories = {}
  const cilindrate = {}
  const marche = {}
  const modelli = {}
  const allestimenti = {}
  const citta = {}
  
  // Filtra le moto in base ai filtri attuali (escluso il filtro per cui stiamo calcolando le stats)
  const filteredMotos = motos.value.filter(moto => {
    if (filters.value.categoria && moto.categoria !== filters.value.categoria) return false
    
    if (filters.value.cilindrata) {
      const motoCilindrataNormalizzata = normalizeCilindrata(moto.cilindrata, moto.modello)
      const filtroCilindrata = parseInt(filters.value.cilindrata)
      if (motoCilindrataNormalizzata !== filtroCilindrata) return false
    }
    
    if (filters.value.marca && moto.marca !== filters.value.marca) return false
    if (filters.value.modello && moto.modello !== filters.value.modello) return false
    if (filters.value.allestimento && moto.allestimento !== filters.value.allestimento) return false
    
    if (filters.value.citta) {
      const hasConcessionarioInCitta = moto.concessionari?.some(c => {
        if (!c || !c.citta) return false
        return c.citta.trim().toLowerCase() === filters.value.citta.trim().toLowerCase()
      }) || false
      return hasConcessionarioInCitta
    }
    
    return true
  })
  
  filteredMotos.forEach(moto => {
    if (moto.categoria) {
      categories[moto.categoria] = (categories[moto.categoria] || 0) + 1
    }
    
    if (moto.cilindrata || moto.modello) {
      const cilindrataNormalizzata = normalizeCilindrata(moto.cilindrata, moto.modello)
      if (cilindrataNormalizzata) {
        cilindrate[cilindrataNormalizzata] = (cilindrate[cilindrataNormalizzata] || 0) + 1
      }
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
    
    if (moto.concessionari && Array.isArray(moto.concessionari)) {
      moto.concessionari.forEach(concessionario => {
        if (concessionario && concessionario.citta) {
          const cittaValue = typeof concessionario.citta === 'string' 
            ? concessionario.citta.trim() 
            : String(concessionario.citta || '').trim()
          
          if (cittaValue && cittaValue.length > 0) {
            citta[cittaValue] = (citta[cittaValue] || 0) + 1
          }
        }
      })
    }
  })
  
  const cittaArray = Object.entries(citta).map(([name, count]) => ({ name, count }))
  
  stats.value = {
    categorie: Object.entries(categories).map(([name, count]) => ({ name, count })),
    cilindrate: Object.entries(cilindrate).map(([value, count]) => ({ value: parseInt(value), count })),
    marche: Object.entries(marche).map(([name, count]) => ({ name, count })),
    modelli: Object.entries(modelli).map(([name, count]) => ({ name, count })),
    allestimenti: Object.entries(allestimenti).map(([name, count]) => ({ name, count })),
    citta: cittaArray.sort((a, b) => a.name.localeCompare(b.name))
  }
}

// Load motos with pagination (ottimizzato per performance)
const loadMotos = async () => {
  try {
    loading.value = true
    
    // Carica solo le prime 24 moto inizialmente (infinite scroll)
    const response = await $fetch('/api/motos', { 
      query: {
        page: currentPage.value,
        limit: 24, // Carica solo 24 moto per volta (infinite scroll)
        ...filters.value
      }
    })
    
    console.log('📦 Risposta API:', response)
    
    // Gestisci sia il formato nuovo (con data) che quello vecchio (array diretto)
    // Sostituisci sempre i dati quando cambia pagina (paginazione lato server)
    if (response && Array.isArray(response)) {
      motos.value = response
    } else if (response && response.data && Array.isArray(response.data)) {
      motos.value = response.data
      // Aggiorna totalPages e totalMotos dal response
      if (response.total) {
        totalMotos.value = response.total
        serverTotalPages.value = Math.ceil(response.total / 24)
      }
    } else {
      console.error('❌ Formato risposta non valido:', response)
      motos.value = []
    }
    
    console.log('✅ Moto caricate per pagina', currentPage.value, ':', motos.value.length)
  } catch (error) {
    console.error('❌ Errore caricamento moto:', error)
    console.error('❌ Dettagli errore:', error.message, error.stack)
    alert('Errore nel caricamento delle moto. Controlla la console per i dettagli.')
    motos.value = []
  } finally {
    loading.value = false
  }
}

// Carica statistiche (inclusa città) da API dedicata, indipendente dai dati moto caricati
const loadStats = async () => {
  try {
    const res = await $fetch('/api/motos/stats', {
      query: {
        ...filters.value
      }
    })
    if (res) {
      stats.value = {
        categorie: Array.isArray(res.categorie) ? res.categorie : [],
        cilindrate: Array.isArray(res.cilindrate) ? res.cilindrate : [],
        marche: Array.isArray(res.marche) ? res.marche : [],
        modelli: Array.isArray(res.modelli) ? res.modelli : [],
        allestimenti: Array.isArray(res.allestimenti) ? res.allestimenti : [],
        citta: Array.isArray(res.citta) ? res.citta : []
      }
      console.log('✅ Stats caricate:', stats.value)
    }
  } catch (error) {
    console.error('❌ Errore caricamento stats:', error)
  }
}

const goToPage = async (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // Ricarica le moto per la nuova pagina
    await loadMotos()
  }
}

// Watch filters to reload motos
watch(filters, () => {
  if (isRestoringFromModal.value) {
    return
  }
  const hasRestore = (typeof window !== 'undefined') ? !!sessionStorage.getItem('scrollPosition') : false
  // #region agent log
  if (hasRestore) fetch('http://127.0.0.1:7242/ingest/f0ef44a4-b200-4f2c-8cb5-be77d0ed2316',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:'debug-session',runId:'run1',hypothesisId:'H3',location:'pages/index.vue:watch(filters)',message:'filters_watch_triggered_during_restore',data:{currentPageBefore:currentPage.value,filters:{citta:filters.value?.citta||'',categoria:filters.value?.categoria||'',marca:filters.value?.marca||''}},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
  currentPage.value = 1
  loadMotos()
  loadStats()
}, { deep: true })

</script>