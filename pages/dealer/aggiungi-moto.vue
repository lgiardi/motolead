<template>
  <div class="min-h-screen w-full bg-gray-50 font-sans">
    <!-- Header -->
    <DealerHeader />

    <!-- Main Content -->
    <main class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Page Title -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900">Aggiungi Nuova Moto</h1>
        <p class="text-gray-600 mt-2">Inserisci i dettagli della moto che vuoi mettere in vendita</p>
      </div>

      <!-- Form -->
      <div class="bg-white rounded-lg shadow p-8">
        <form @submit.prevent="submitForm" class="space-y-8">
          
          <!-- Selezione Moto dal Catalogo -->
          <div>
            <h2 class="text-xl font-semibold text-gray-900 mb-6">Seleziona Moto dal Catalogo</h2>
            <div class="space-y-4">
              
              <!-- Filtro di ricerca -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Cerca Moto</label>
                <input 
                  v-model="searchQuery" 
                  type="text"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                  placeholder="Cerca per marca, modello, allestimento..."
                  @input="filterMotos"
                />
              </div>

              <!-- Lista Moto -->
              <div v-if="displayedMotos.length > 0" class="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                <div 
                  v-for="moto in displayedMotos" 
                  :key="moto._id"
                  @click="selectMoto(moto)"
                  :class="[
                    'p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors',
                    selectedMoto?._id === moto._id ? 'bg-[#90c149] bg-opacity-10 border-[#90c149]' : ''
                  ]"
                >
                  <div class="flex items-center space-x-4">
                    <img 
                      :src="moto.immagineUrl || 'https://via.placeholder.com/80x60'" 
                      :alt="moto.marca + ' ' + moto.modello"
                      class="w-16 h-12 object-cover rounded"
                    />
                    <div class="flex-1">
                      <h3 class="font-medium text-gray-900">{{ moto.marca }} {{ moto.modello }}</h3>
                      <p class="text-sm text-gray-500">{{ moto.categoria }} • {{ moto.cilindrata }}cc</p>
                      <p v-if="moto.allestimento" class="text-sm text-gray-500">{{ moto.allestimento }}</p>
                    </div>
                    <div class="text-sm text-gray-500">
                      €{{ moto.prezzo?.toLocaleString() || 'N/A' }}
                    </div>
                  </div>
                </div>
                
                <!-- Messaggio se ci sono più risultati -->
                <div v-if="filteredMotos.length > displayedLimit" class="p-4 text-center border-t border-gray-200 bg-gray-50">
                  <p class="text-sm text-gray-600">
                    Mostrate {{ displayedLimit }} di {{ filteredMotos.length }} moto trovate.
                    <span v-if="searchQuery" class="font-semibold">Affina la ricerca per vedere meno risultati.</span>
                  </p>
                </div>
              </div>

              <!-- Moto Selezionata -->
              <div v-if="selectedMoto" class="mt-6 p-6 bg-green-50 border border-green-200 rounded-lg">
                <h3 class="text-xl font-bold text-green-800 mb-4">Moto Selezionata</h3>
                <div class="flex items-start space-x-6">
                  <img 
                    :src="selectedMoto.immagineUrl || 'https://via.placeholder.com/120x90'" 
                    :alt="selectedMoto.marca + ' ' + selectedMoto.modello"
                    class="w-32 h-24 object-cover rounded-lg"
                  />
                  <div class="flex-1">
                    <h4 class="text-2xl font-bold text-green-900 mb-2">
                      {{ selectedMoto.marca }} {{ selectedMoto.modello }}
                    </h4>
                    <p v-if="selectedMoto.allestimento" class="text-lg text-green-700 mb-2">
                      {{ selectedMoto.allestimento }}
                    </p>
                    <div class="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span class="font-medium text-green-800">Categoria:</span>
                        <span class="text-green-700 ml-2">{{ selectedMoto.categoria }}</span>
                      </div>
                      <div>
                        <span class="font-medium text-green-800">Cilindrata:</span>
                        <span class="text-green-700 ml-2">{{ selectedMoto.cilindrata }}cc</span>
                      </div>
                      <div>
                        <span class="font-medium text-green-800">Prezzo Listino:</span>
                        <span class="text-green-700 ml-2">€{{ selectedMoto.prezzo?.toLocaleString() || 'N/A' }}</span>
                      </div>
                      <div>
                        <span class="font-medium text-green-800">Peso:</span>
                        <span class="text-green-700 ml-2">{{ selectedMoto.pesoASecco || 'N/A' }} kg</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="text-center py-8 text-gray-500">
                <p>Nessuna moto trovata</p>
              </div>

            </div>
          </div>

          <!-- Dati del Concessionario -->
          <div v-if="selectedMoto">
            <h2 class="text-xl font-semibold text-gray-900 mb-6">I Tuoi Dati per questa Moto</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

              <!-- Sede dell'offerta -->
              <div v-if="sediList.length > 1" class="md:col-span-2">
                <label class="block text-sm font-medium text-gray-700 mb-2">Sede dell’offerta *</label>
                <select
                  v-model="formData.concessionario_sede_id"
                  required
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                >
                  <option value="" disabled>Seleziona sede</option>
                  <option v-for="s in sediList" :key="s.id" :value="s.id">
                    {{ sedeLabel(s) }}
                  </option>
                </select>
              </div>
              
              <!-- Quantità -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Quantità Disponibile *</label>
                <input 
                  v-model.number="formData.quantita" 
                  type="number" 
                  required
                  min="1"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                  placeholder="es. 2"
                />
              </div>

              <!-- Colori (selezione multipla) -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Colori Disponibili *</label>
                <div class="space-y-2 border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto">
                  <label v-for="colore in ['Nero', 'Bianco', 'Rosso', 'Blu', 'Verde', 'Giallo', 'Arancione', 'Grigio', 'Argento', 'Oro']" 
                         :key="colore"
                         class="flex items-center">
                    <input 
                      type="checkbox"
                      :value="colore"
                      v-model="formData.colori"
                      class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                    />
                    <span class="ml-2 text-sm text-gray-700">{{ colore }}</span>
                  </label>
                </div>
                <p class="text-xs text-gray-500 mt-1">Seleziona uno o più colori disponibili</p>
              </div>

              <!-- Stato Consegna -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Stato Consegna *</label>
                <select 
                  v-model="formData.statoConsegna" 
                  required
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                  @change="handleStatoConsegnaChange"
                >
                  <option value="ordinabili">Ordinabili</option>
                  <option value="in_pronta_consegna">In Pronta Consegna</option>
                  <option value="in_arrivo">In Arrivo</option>
                </select>
              </div>

              <!-- Data Arrivo (solo se stato = in_arrivo) -->
              <div v-if="formData.statoConsegna === 'in_arrivo'">
                <label class="block text-sm font-medium text-gray-700 mb-2">Data Arrivo Prevista *</label>
                <input 
                  v-model="formData.dataArrivo" 
                  type="date"
                  required
                  :min="getTodayDate()"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                />
              </div>

              <!-- KM Zero -->
              <div>
                <label class="flex items-center">
                  <input 
                    v-model="formData.kmZero" 
                    type="checkbox"
                    class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                  />
                  <span class="ml-2 text-sm font-medium text-gray-700">KM Zero</span>
                </label>
                <p class="text-xs text-gray-500 mt-1 ml-6">Marca se la moto è km zero</p>
              </div>

              <!-- Test ride -->
              <div>
                <label class="flex items-center">
                  <input 
                    v-model="formData.testRide" 
                    type="checkbox"
                    class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                  />
                  <span class="ml-2 text-sm font-medium text-gray-700">Offri test ride per questa moto</span>
                </label>
                <p class="text-xs text-gray-500 mt-1 ml-6">Indica se offri la possibilità di provare la moto</p>
              </div>

              <!-- Prezzo del Concessionario -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Il Tuo Prezzo (€) *</label>
                <input 
                  v-model.number="formData.prezzoConcessionario" 
                  type="number" 
                  required
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                  placeholder="es. 11500"
                />
                <p class="text-xs text-gray-500 mt-1">Prezzo di listino: €{{ selectedMoto.prezzo?.toLocaleString() || 'N/A' }}</p>
              </div>

              <!-- Inclusi nel prezzo -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Inclusi nel prezzo</label>
                <div v-if="inclusiList.length === 0" class="text-sm text-gray-500">Caricamento voci...</div>
                <div v-else class="space-y-2">
                  <label v-for="inc in inclusiList" :key="inc.chiave" class="flex items-center">
                    <input
                      v-model="formData.promozioni[inc.chiave]"
                      type="checkbox"
                      class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                    >
                    <span class="ml-2 text-sm text-gray-700">{{ inc.label }}</span>
                  </label>
                </div>
              </div>

            </div>
          </div>

          <!-- Foto del Concessionario (Opzionali) -->
          <div v-if="selectedMoto">
            <h2 class="text-xl font-semibold text-gray-900 mb-6">Le Tue Foto (Opzionali)</h2>
            <div class="space-y-4">
              
              <!-- Foto Principale -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Foto Principale</label>
                <input 
                  v-model="formData.fotoPrincipale" 
                  type="url"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                  placeholder="https://esempio.com/tua-foto.jpg"
                />
                <p class="text-xs text-gray-500 mt-1">Aggiungi la tua foto se vuoi (opzionale)</p>
              </div>

              <!-- Galleria Foto -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Galleria Foto</label>
                <div class="space-y-2">
                  <div v-for="(url, index) in formData.fotoGallery" :key="index" class="flex gap-2">
                    <input 
                      v-model="formData.fotoGallery[index]" 
                      type="url"
                      class="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                      :placeholder="`Foto ${index + 1}`"
                    />
                    <button 
                      type="button"
                      @click="removeFoto(index)"
                      class="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                    >
                      ✕
                    </button>
                  </div>
                  <button 
                    type="button"
                    @click="addFoto"
                    class="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-[#90c149] hover:text-[#90c149]"
                  >
                    + Aggiungi Foto
                  </button>
                </div>
                <p class="text-xs text-gray-500 mt-1">Aggiungi le tue foto se vuoi (opzionale)</p>
              </div>

            </div>
          </div>

          <!-- Note -->
          <div v-if="selectedMoto">
            <h2 class="text-xl font-semibold text-gray-900 mb-6">Note Aggiuntive</h2>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Note per i Clienti</label>
              <textarea 
                v-model="formData.note" 
                rows="4"
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
                placeholder="Note aggiuntive, condizioni speciali, etc..."
              ></textarea>
            </div>
          </div>

          <!-- Submit Buttons -->
          <div class="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <NuxtLink 
              to="/dealer/dashboard"
              class="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annulla
            </NuxtLink>
            <button 
              type="submit"
              :disabled="loading"
              class="px-6 py-3 bg-[#90c149] text-white rounded-lg hover:bg-[#7ba83a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="loading">Salvataggio...</span>
              <span v-else>Aggiungi Moto</span>
            </button>
          </div>

        </form>
      </div>
    </main>
  </div>
</template>

<script setup>
// Questo middleware protegge la pagina - solo concessionari autenticati possono accedere
definePageMeta({
  middleware: 'dealer',
  layout: false
})

const loading = ref(false)
const user = ref(null)

// Inizializza Supabase
const supabase = useSupabaseClient()

// Inclusi nel prezzo (dal DB)
const { getInclusiNelPrezzo } = useInclusiNelPrezzo()
const inclusiList = ref([])

// Moto data
const motos = ref([]) // Tutte le moto caricate dal server
const filteredMotos = ref([]) // Moto filtrate dalla ricerca
const displayedMotos = ref([]) // Moto visualizzate (max 12)
const selectedMoto = ref(null)
const searchQuery = ref('')
const displayedLimit = 12 // Limite di moto visualizzate

// Form data
const sediList = ref([])

const formData = ref({
  concessionario_sede_id: '',
  quantita: 1,
  colore: '', // Mantenuto per compatibilità, ma useremo colori (array)
  colori: [], // Array per selezione multipla colori
  prezzoConcessionario: null,
  statoConsegna: 'ordinabili', // 'in_pronta_consegna', 'in_arrivo', 'ordinabili'
  dataArrivo: null, // Data per stato "in_arrivo"
  kmZero: false, // Campo km zero
  testRide: false, // Offri test ride (default false, true solo se il concessionario lo spunta)
  promozioni: {}, // Dinamico: { [chiave]: boolean } da inclusi_nel_prezzo
  fotoPrincipale: '',
  fotoGallery: [''],
  note: '',
  // Offerte di finanziamento
  tassoInteresse: null,
  durataMesi: null,
  anticipoPercentuale: null,
  offerteFinanziamento: {
    tassoZero: false,
    anticipoRidotto: false,
    estinzioneAnticipata: false,
    primaRataDifferita: false
  }
})

// Load inclusi e moto
const sedeLabel = (s) => {
  const parts = [s.nome, s.citta, s.via].filter(Boolean)
  return parts.length ? parts.join(' — ') : s.id
}

const loadSedi = async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) return
    const res = await $fetch('/api/dealer/sedi', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    sediList.value = res?.sedi || []
    if (sediList.value.length === 1) {
      formData.value.concessionario_sede_id = sediList.value[0].id
    }
  } catch (e) {
    console.warn('Sedi non caricate:', e)
    sediList.value = []
  }
}

const loadInclusi = async () => {
  inclusiList.value = await getInclusiNelPrezzo()
  // Inizializza formData.promozioni con tutte le chiavi a false
  for (const inc of inclusiList.value) {
    if (formData.value.promozioni[inc.chiave] === undefined) {
      formData.value.promozioni[inc.chiave] = false
    }
  }
}

// Load motos from API
const loadMotos = async () => {
  try {
    await loadInclusi()
    console.log('🚀 Caricamento moto...')
    // Carica tutte le moto del catalogo (limit=10000 per ottenere tutte le moto)
    const response = await $fetch('/api/motos', {
      params: {
        limit: 10000,
        page: 1,
        include_all: 'true' // Bypassa filtro is_disponibile per vedere tutto il catalogo
      }
    })
    console.log('✅ Risposta API:', response)
    
    // Gestisci sia formato nuovo (oggetto) che vecchio (array)
    let motosArray = []
    if (Array.isArray(response)) {
      // Formato vecchio: array diretto
      motosArray = response
      console.log('📊 Formato array diretto, caricate', motosArray.length, 'moto')
    } else if (response && response.data && Array.isArray(response.data)) {
      // Formato nuovo: oggetto con data
      motosArray = response.data
      console.log('📊 Formato oggetto, caricate', motosArray.length, 'moto su', response.total, 'totali')
    } else {
      console.error('❌ Formato risposta non valido:', response)
      alert('Errore nel formato dei dati ricevuti. Ricarica la pagina.')
      return
    }
    
    motos.value = motosArray
    filteredMotos.value = motosArray
    updateDisplayedMotos()
    
    console.log('✅ Moto salvate in motos.value:', motos.value.length)
  } catch (error) {
    console.error('❌ Errore nel caricamento delle moto:', error)
    alert('Errore nel caricamento delle moto. Ricarica la pagina.')
  }
}

// Aggiorna le moto visualizzate (limite di 12)
const updateDisplayedMotos = () => {
  displayedMotos.value = filteredMotos.value.slice(0, displayedLimit)
}

// Filter motos
const filterMotos = () => {
  const query = searchQuery.value.toLowerCase().trim()
  
  if (!query) {
    // Se non c'è query, mostra tutte le moto caricate
    filteredMotos.value = motos.value
  } else {
    // Se c'è una query di ricerca, filtra le moto
    filteredMotos.value = motos.value.filter(moto => {
      const marca = (moto.marca || '').toLowerCase()
      const modello = (moto.modello || '').toLowerCase()
      const allestimento = (moto.allestimento || '').toLowerCase()
      const categoria = (moto.categoria || '').toLowerCase()
      
      // Cerca in marca, modello, allestimento e categoria
      return marca.includes(query) ||
             modello.includes(query) ||
             allestimento.includes(query) ||
             categoria.includes(query) ||
             // Cerca anche nella combinazione marca + modello
             `${marca} ${modello}`.includes(query) ||
             // Cerca nella combinazione marca + modello + allestimento
             `${marca} ${modello} ${allestimento}`.includes(query)
    })
  }
  
  // Limita a 12 moto visualizzate
  updateDisplayedMotos()
}

// Select moto
const selectMoto = (moto) => {
  selectedMoto.value = moto
  // Pre-fill some data
  formData.value.prezzoConcessionario = moto.prezzo
}

// Handle stato consegna change
const handleStatoConsegnaChange = () => {
  if (formData.value.statoConsegna !== 'in_arrivo') {
    formData.value.dataArrivo = null
  }
}

// Get today date in YYYY-MM-DD format
const getTodayDate = () => {
  return new Date().toISOString().split('T')[0]
}

// Add foto
const addFoto = () => {
  formData.value.fotoGallery.push('')
}

// Remove foto
const removeFoto = (index) => {
  formData.value.fotoGallery.splice(index, 1)
}

// Submit form
const submitForm = async () => {
  console.log('🚀 Submit form chiamato!')
  console.log('User:', user.value)
  console.log('Selected moto:', selectedMoto.value)
  
  if (!user.value) {
    console.log('❌ User non loggato! Devi fare login prima.')
    alert('❌ Devi essere loggato per aggiungere moto!')
    await navigateTo('/')
    return
  }
  
  if (!selectedMoto.value) {
    console.log('❌ Nessuna moto selezionata!')
    alert('❌ Seleziona una moto dal catalogo!')
    return
  }
  
  console.log('✅ Inizio inserimento nel database...')
  loading.value = true
  
  try {
    // Validazione colori
    if (!formData.value.colori || formData.value.colori.length === 0) {
      alert('Seleziona almeno un colore disponibile')
      return
    }

    // Validazione data arrivo se stato è "in_arrivo"
    if (formData.value.statoConsegna === 'in_arrivo' && !formData.value.dataArrivo) {
      alert('Inserisci la data di arrivo prevista per le moto in arrivo')
      return
    }

    if (sediList.value.length > 1 && !formData.value.concessionario_sede_id) {
      alert('Seleziona la sede per questa offerta')
      return
    }

    // Prepara i dati per l'API
    // Assicurati che l'ID sia nel formato corretto (stringa)
    const motoId = selectedMoto.value.id || selectedMoto.value._id
    if (!motoId) {
      console.error('❌ ID moto non valido:', selectedMoto.value)
      alert('Errore: ID moto non valido. Ricarica la pagina e riprova.')
      return
    }

    const motoData = {
      moto_id: String(motoId), // Converti esplicitamente a stringa
      concessionario_sede_id: formData.value.concessionario_sede_id || undefined,
      prezzo_speciale: formData.value.prezzoConcessionario,
      quantita: formData.value.quantita,
      colore: formData.value.colori.length > 0 ? formData.value.colori[0] : null, // Mantenuto per compatibilità
      colori: formData.value.colori, // Array di colori
      stato_consegna: formData.value.statoConsegna,
      data_arrivo: formData.value.statoConsegna === 'in_arrivo' ? formData.value.dataArrivo : null,
      km_zero: formData.value.kmZero || false,
      test_ride: formData.value.testRide !== false,
      promozioni: formData.value.promozioni, // Oggetto direttamente, non stringa JSON
      foto_principale: formData.value.fotoPrincipale || null,
      foto_gallery: formData.value.fotoGallery.filter(url => url.trim()), // Array direttamente, non stringa JSON
      note: formData.value.note || null,
      tasso_interesse: formData.value.tassoInteresse || null,
      durata_mesi: formData.value.durataMesi || null,
      anticipo_percentuale: formData.value.anticipoPercentuale || null,
      offerte_finanziamento: formData.value.offerteFinanziamento // Oggetto direttamente, non stringa JSON
    }
    
    console.log('📝 Dati da inviare all\'API:', motoData)
    console.log('📝 Moto ID:', selectedMoto.value.id)
    console.log('📝 User ID:', user.value.id)
    
    // Usa l'API endpoint per aggiungere la moto
    console.log('🔄 Chiamata API add-moto...')
    const result = await $fetch('/api/dealer/add-moto', {
      method: 'POST',
      body: {
        user_id: user.value.id,
        motoData: motoData
      }
    })

    console.log('📊 Risultato API:', result)

    if (!result.success) {
      console.error('❌ API ha restituito errore:', result.error)
      throw new Error(result.error || 'Errore nell\'aggiunta della moto')
    }
    
    console.log('✅ Inserimento completato con successo!')
    console.log('📊 Data ricevuta:', result.data)
    
    // Success message
    alert('✅ Moto aggiunta con successo!')
    
    // Redirect to gestisci moto
    console.log('🔄 Redirect a gestisci-moto...')
    await navigateTo('/dealer/gestisci-moto')
    
  } catch (error) {
    console.error('❌ Errore nell\'aggiunta della moto:', error)
    console.error('❌ Error details:', error.data)
    console.error('❌ Error message:', error.message)
    console.error('❌ Error response:', error.response)
    
    // Mostra un messaggio di errore più dettagliato
    let errorMessage = 'Errore nell\'aggiunta della moto. Riprova.'
    
    if (error.data?.error) {
      errorMessage = error.data.error
    } else if (error.message) {
      errorMessage = error.message
    } else if (error.response?.data?.error) {
      errorMessage = error.response.data.error
    }
    
    alert(errorMessage)
  } finally {
    console.log('🏁 Form completato, loading = false')
    loading.value = false
  }
}

// Load user and motos on mount
onMounted(async () => {
  try {
    console.log('🚀 Inizio caricamento pagina...')
    
    // Prova prima con getSession
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    console.log('📊 Sessione ricevuta:', session)
    console.log('❌ Errore sessione:', sessionError)
    
    if (session && session.user) {
      user.value = session.user
      console.log('👤 User caricato da sessione:', user.value)
      console.log('✅ User ID:', user.value?.id)
      await loadSedi()
      // Carica le moto
      await loadMotos()
      return
    }
    
    // Se non c'è sessione, prova con getUser
    console.log('🔄 Tentativo con getUser...')
    const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser()
    console.log('👤 User da getUser:', currentUser)
    console.log('❌ Errore getUser:', userError)
    
    if (userError) {
      console.error('❌ Errore nel caricamento utente:', userError)
      alert('Errore nel caricamento utente. Ricarica la pagina.')
      return
    }
    
    if (!currentUser) {
      console.log('❌ Nessun utente trovato, redirect a login')
      alert('❌ Devi essere loggato per aggiungere moto!')
      await navigateTo('/auth/login')
      return
    }
    
    user.value = currentUser
    console.log('👤 User caricato da getUser:', user.value)
    console.log('✅ User ID:', user.value?.id)
    await loadSedi()
    // Carica le moto
    await loadMotos()
  } catch (error) {
    console.error('❌ Errore generale:', error)
    console.error('❌ Stack trace:', error.stack)
    console.error('❌ Error message:', error.message)
    alert('Errore nel caricamento. Ricarica la pagina.')
  }
})
</script>

<style scoped>
/* Stili personalizzati se necessari */
</style>
