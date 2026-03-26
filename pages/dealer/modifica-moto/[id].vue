<template>
  <div class="min-h-screen w-full bg-gray-50 font-sans">
    <!-- Header -->
    <DealerHeader />

    <!-- Main Content -->
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      <!-- Loading State -->
      <div v-if="loading" class="text-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-[#90c149] mx-auto"></div>
        <p class="mt-4 text-gray-600">Caricamento moto...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-lg p-6">
        <h2 class="text-lg font-semibold text-red-800 mb-2">Errore</h2>
        <p class="text-red-700">{{ error }}</p>
        <NuxtLink 
          to="/dealer/gestisci-moto" 
          class="mt-4 inline-block px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
        >
          Torna alla Gestione Moto
        </NuxtLink>
      </div>

      <!-- Form -->
      <div v-else-if="selectedMoto" class="bg-white rounded-lg shadow p-8">
        <form @submit.prevent="submitForm" class="space-y-8">
          
          <!-- Moto Selezionata (FISSA - NON MODIFICABILE) -->
          <div>
            <h2 class="text-xl font-semibold text-gray-900 mb-6">Moto Selezionata</h2>
            <div class="p-6 bg-green-50 border border-green-200 rounded-lg">
              <h3 class="text-xl font-bold text-green-800 mb-4">Moto da Modificare</h3>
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
        </div>

          <!-- Dati del Concessionario (MODIFICABILI) -->
          <div>
            <h2 class="text-xl font-semibold text-gray-900 mb-6">I Tuoi Dati per questa Moto</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">

              <div v-if="sediList.length > 1" class="md:col-span-2">
                <label class="block text-sm font-medium text-gray-700 mb-2">Sede dell’offerta</label>
                <select
                  v-model="formData.concessionario_sede_id"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                >
                  <option value="">—</option>
                  <option v-for="s in sediList" :key="s.id" :value="s.id">{{ sedeLabel(s) }}</option>
                </select>
              </div>
              
              <!-- Quantità -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Quantità Disponibile *</label>
                <input 
                  v-model="formData.quantita"
                  type="number" 
                  min="1"
                  required
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                  placeholder="Es: 1"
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
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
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
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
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

              <!-- Prezzo Concessionario -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Prezzo di Vendita *</label>
                <div class="relative">
                  <span class="absolute left-3 top-2 text-gray-500">€</span>
                <input 
                    v-model="formData.prezzoConcessionario"
                  type="number" 
                    min="0"
                    step="0.01"
                  required
                    class="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                    placeholder="0.00"
                />
                </div>
                <p class="text-xs text-gray-500 mt-1">Prezzo listino: €{{ selectedMoto.prezzo?.toLocaleString() || 'N/A' }}</p>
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

              <!-- Galleria Foto -->
              <div class="md:col-span-2">
                <label class="block text-sm font-medium text-gray-700 mb-2">Galleria Foto</label>
                <div class="space-y-2">
                  <div v-for="(url, index) in formData.fotoGallery" :key="index" class="flex gap-2">
                    <input 
                      v-model="formData.fotoGallery[index]" 
                      type="url"
                      class="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                      :placeholder="`Foto ${index + 1}`"
                    />
                    <button 
                      type="button"
                      @click="removeFoto(index)"
                      class="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-sm"
                    >
                      ✕
                    </button>
                  </div>
                  <button 
                    type="button"
                    @click="addFoto"
                    class="w-full py-2 border-2 border-dashed border-gray-300 rounded-md text-gray-500 hover:border-[#90c149] hover:text-[#90c149] text-sm"
                  >
                    + Aggiungi Foto
                  </button>
                </div>
              </div>

              <!-- Foto Principale -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">URL Foto Principale</label>
                <input 
                  v-model="formData.fotoPrincipale" 
                  type="url"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                  placeholder="https://esempio.com/foto.jpg"
                />
              </div>

              <!-- Note -->
              <div class="md:col-span-2">
                <label class="block text-sm font-medium text-gray-700 mb-2">Note Aggiuntive</label>
                <textarea 
                  v-model="formData.note"
                  rows="4"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#90c149] focus:border-[#90c149]"
                  placeholder="Condizioni particolari, accessori inclusi, storia del veicolo..."
                ></textarea>
              </div>
            </div>
          </div>

          <!-- Submit Button -->
          <div class="flex justify-end space-x-4 pt-6 border-t">
            <NuxtLink 
              to="/dealer/gestisci-moto" 
              class="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Annulla
            </NuxtLink>
            <button 
              type="submit"
              :disabled="submitting"
              class="px-6 py-2 bg-[#90c149] text-white rounded-md hover:bg-[#7ba83a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ submitting ? 'Aggiornamento...' : 'Aggiorna Moto' }}
            </button>
          </div>
        </form>
      </div>
      </div>
  </div>
</template>

<script setup>
// Protezione della pagina
definePageMeta({
  middleware: 'dealer',
  layout: false
})

const route = useRoute()
const routeParam = route.params.id

const isUuidParam = (s) =>
  typeof s === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)

const user = ref(null)
const motoConcessionariRecordId = ref(null)
const sediList = ref([])
const selectedMoto = ref(null)
const loading = ref(true)
const submitting = ref(false)
const error = ref(null)

// Inclusi nel prezzo (dal DB)
const { getInclusiNelPrezzo } = useInclusiNelPrezzo()
const inclusiList = ref([])

// Form data
const formData = ref({
  concessionario_sede_id: '',
  quantita: 1,
  colore: '', // Mantenuto per compatibilità
  colori: [], // Array per selezione multipla colori
  prezzoConcessionario: '',
  statoConsegna: 'ordinabili', // 'in_pronta_consegna', 'in_arrivo', 'ordinabili'
  dataArrivo: null, // Data per stato "in_arrivo"
  kmZero: false, // Campo km zero
  testRide: false, // Offri test ride (default false, carica valore dal DB)
  promozioni: {}, // Dinamico: { [chiave]: boolean } da inclusi_nel_prezzo
  fotoPrincipale: '',
  fotoGallery: [''],
  note: ''
})

// Inizializza Supabase
const supabase = useSupabaseClient()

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
  } catch (e) {
    console.warn('Sedi non caricate:', e)
    sediList.value = []
  }
}

// Carica i dati della moto
const loadMotoData = async () => {
  try {
    loading.value = true
    error.value = null

    // Carica inclusi nel prezzo (per checkbox dinamici)
    inclusiList.value = await getInclusiNelPrezzo()

    // Aspetta che l'utente sia caricato
    while (!user.value) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    console.log('🔍 Caricamento moto param:', routeParam)
    console.log('🔍 User ID:', user.value.id)

    // Prima trova il concessionario
    const { data: concessionario, error: dealerError } = await supabase
      .from('concessionari')
      .select('id')
      .eq('user_id', user.value.id)
      .single()

    if (dealerError || !concessionario) {
      throw new Error('Concessionario non trovato')
    }

    console.log('🔍 Concessionario trovato:', concessionario.id)

    let motoConcessionario = null

    if (isUuidParam(routeParam)) {
      const { data: byRec, error: recErr } = await supabase
        .from('moto_concessionari')
        .select('*')
        .eq('id', routeParam)
        .eq('concessionario_id', concessionario.id)
        .maybeSingle()
      if (!recErr && byRec) {
        motoConcessionario = byRec
        motoConcessionariRecordId.value = byRec.id
      }
    }

    if (!motoConcessionario) {
      const { data: rows, error: mcError } = await supabase
        .from('moto_concessionari')
        .select('*')
        .eq('moto_id', routeParam)
        .eq('concessionario_id', concessionario.id)
        .order('created_at', { ascending: true })

      if (mcError || !rows?.length) {
        throw new Error('Moto non trovata per questo concessionario')
      }
      if (rows.length > 1) {
        throw new Error('Hai più offerte per questa moto: modifica dalla pagina Gestisci moto (elenco).')
      }
      motoConcessionario = rows[0]
      motoConcessionariRecordId.value = motoConcessionario.id
    }

    const catalogMotoId = motoConcessionario.moto_id

    // Carica i dati della moto dal catalogo
    const { data: motosFromSupabase, error: motosError } = await supabase
      .from('moto')
      .select('*')

    if (motosError) {
      throw new Error('Errore nel caricamento catalogo moto')
    }

    // Trova la moto nel catalogo
    const supabaseMoto = motosFromSupabase.find(sm => sm.id === catalogMotoId || String(sm.id) === String(catalogMotoId))
    if (!supabaseMoto) {
      throw new Error('Moto non trovata nel catalogo')
    }

    // Combina i dati
    selectedMoto.value = {
      ...supabaseMoto,
      ...motoConcessionario,
      immagineUrl: supabaseMoto.immagine_copertina
    }

    // Helper per parsare JSON o array
    const parseJsonOrArray = (value) => {
      if (!value) return null
      if (Array.isArray(value)) return value
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value)
          return Array.isArray(parsed) ? parsed : null
        } catch {
          return null
        }
      }
      return null
    }

    // Popola il form con i dati esistenti
    const colori = parseJsonOrArray(motoConcessionario.colori) || 
                   (motoConcessionario.colore ? [motoConcessionario.colore] : [])
    
    const parsedPromo = motoConcessionario.promozioni
      ? (typeof motoConcessionario.promozioni === 'string'
          ? JSON.parse(motoConcessionario.promozioni)
          : motoConcessionario.promozioni)
      : {}
    const promozioni = {}
    for (const inc of inclusiList.value) {
      promozioni[inc.chiave] = parsedPromo[inc.chiave] === true || parsedPromo[inc.chiave] === 'true'
    }

    formData.value = {
      concessionario_sede_id: motoConcessionario.concessionario_sede_id || '',
      quantita: motoConcessionario.quantita || 1,
      colore: motoConcessionario.colore || '',
      colori: colori,
      prezzoConcessionario: motoConcessionario.prezzo_speciale || '',
      statoConsegna: motoConcessionario.stato_consegna || 'ordinabili',
      dataArrivo: motoConcessionario.data_arrivo || null,
      kmZero: motoConcessionario.km_zero || false,
      testRide: motoConcessionario.test_ride === true || motoConcessionario.test_ride === 'true',
      promozioni: promozioni,
      fotoPrincipale: motoConcessionario.foto_principale || '',
      fotoGallery: parseJsonOrArray(motoConcessionario.foto_gallery) || [''],
      note: motoConcessionario.note || ''
    }

    console.log('✅ Moto caricata:', selectedMoto.value)
    console.log('✅ Form data:', formData.value)

  } catch (err) {
    console.error('❌ Errore nel caricamento moto:', err)
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// Submit form
const submitForm = async () => {
  console.log('🚀 Submit form chiamato!')
  console.log('User:', user.value)
  console.log('Selected moto:', selectedMoto.value)
  
  if (!user.value) {
    console.log('❌ User non loggato! Devi fare login prima.')
    alert('❌ Devi essere loggato per modificare moto!')
    await navigateTo('/')
    return
  }
  
  if (!selectedMoto.value) {
    console.log('❌ Nessuna moto caricata!')
    alert('❌ Errore nel caricamento della moto!')
    return
  }
  
  console.log('✅ Inizio aggiornamento nel database...')
  submitting.value = true
  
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

  try {
    // Prepara i dati per l'aggiornamento
    const motoData = {
      prezzo_speciale: formData.value.prezzoConcessionario,
      quantita: formData.value.quantita,
      colore: formData.value.colori.length > 0 ? formData.value.colori[0] : null, // Mantenuto per compatibilità
      colori: formData.value.colori, // Array di colori
      stato_consegna: formData.value.statoConsegna,
      data_arrivo: formData.value.statoConsegna === 'in_arrivo' ? formData.value.dataArrivo : null,
      km_zero: formData.value.kmZero || false,
      test_ride: formData.value.testRide !== false,
      promozioni: formData.value.promozioni, // Oggetto direttamente
      foto_principale: formData.value.fotoPrincipale || null,
      foto_gallery: formData.value.fotoGallery.filter(url => url.trim()), // Array direttamente
      note: formData.value.note || null
    }
    
    console.log('📝 Dati da aggiornare:', motoData)
    const catalogId = selectedMoto.value.id || selectedMoto.value._id

    const motoPayload = { ...motoData }
    if (formData.value.concessionario_sede_id) {
      motoPayload.concessionario_sede_id = formData.value.concessionario_sede_id
    }

    // Usa l'endpoint API server-side per bypassare RLS
    const response = await $fetch('/api/dealer/update-moto', {
      method: 'POST',
      body: {
        motoId: catalogId,
        motoConcessionariRecordId: motoConcessionariRecordId.value || undefined,
        userId: user.value.id,
        motoData: motoPayload
      }
    })

    console.log('✅ Risposta API aggiornamento:', response)

    console.log('✅ Aggiornamento completato con successo!')
    
    // Success message
    alert('✅ Moto aggiornata con successo!')
    
    // Redirect to gestisci moto
    console.log('🔄 Redirect a gestisci-moto...')
    await navigateTo('/dealer/gestisci-moto')
    
  } catch (error) {
    console.error('❌ Errore nell\'aggiornamento della moto:', error)
    alert('Errore nell\'aggiornamento della moto. Riprova.')
  } finally {
    console.log('🏁 Form completato, submitting = false')
    submitting.value = false
  }
}

// Carica i dati al mount
onMounted(async () => {
  // Aspetta che l'utente sia caricato
  const { data: { user: currentUser } } = await supabase.auth.getUser()
  user.value = currentUser
  
  if (!user.value) {
      await navigateTo('/auth/login')
      return
    }

  await loadSedi()
  await loadMotoData()
})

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
</script>

<style scoped>
/* Stili personalizzati se necessari */
</style>
