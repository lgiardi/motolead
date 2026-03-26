<template>
  <div class="min-h-screen bg-gray-50 py-8 px-4">
    <div class="max-w-6xl mx-auto">
      <h1 class="text-3xl font-bold text-gray-900 mb-6">🧪 Test Estrazione Dati Google Places</h1>
      
      <div class="bg-white rounded-lg shadow p-6 mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Inserisci la ragione sociale del concessionario:
        </label>
        <div class="flex gap-2">
          <input
            v-model="ragioneSociale"
            type="text"
            placeholder="Es: GE MOTORS srl"
            class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
            @keyup.enter="testAPI"
          />
          <button
            @click="testAPI"
            :disabled="loading || !ragioneSociale"
            class="px-6 py-2 bg-[#90c149] text-white rounded-lg font-semibold hover:bg-[#7aa83f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loading ? 'Caricamento...' : 'Estrai Dati' }}
          </button>
          <button
            @click="importToDatabase"
            :disabled="importing || !ragioneSociale || !result || !result.success"
            class="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ importing ? 'Importazione...' : 'Importa in Database' }}
          </button>
        </div>
      </div>

      <!-- Risultato -->
      <div v-if="result" class="bg-white rounded-lg shadow p-6">
        <div v-if="result.success" class="space-y-6">
          <div class="border-b pb-4">
            <h2 class="text-2xl font-bold text-green-600 mb-2">✅ Dati Estratti con Successo</h2>
            <p class="text-gray-600">
              <strong>Ragione sociale ricercata:</strong> {{ result.ragione_sociale_ricercata }}
            </p>
            <p class="text-gray-600">
              <strong>Query utilizzata:</strong> {{ result.query_usata }}
            </p>
          </div>

          <!-- Dati Estratti -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <!-- Informazioni Base -->
            <div class="space-y-4">
              <h3 class="text-xl font-bold text-gray-900">Informazioni Base</h3>
              
              <div class="bg-gray-50 p-4 rounded-lg">
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Ragione Sociale:</span>
                  <p class="text-lg font-bold text-gray-900">{{ result.dati_estratti.ragione_sociale || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Indirizzo Completo:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.indirizzo_completo || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Comune:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.citta || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Provincia:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.provincia || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Regione:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.regione || 'N/A' }}</p>
                </div>
                
                <div>
                  <span class="text-sm font-semibold text-gray-600">CAP:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.cap || 'N/A' }}</p>
                </div>
              </div>
            </div>

            <!-- Contatti e Rating -->
            <div class="space-y-4">
              <h3 class="text-xl font-bold text-gray-900">Contatti e Rating</h3>
              
              <div class="bg-gray-50 p-4 rounded-lg">
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Telefono:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.telefono || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Email:</span>
                  <p class="text-gray-900">{{ result.dati_estratti.email || 'N/A' }}</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Sito Web:</span>
                  <p v-if="result.dati_estratti.sito_web" class="text-gray-900">
                    <a :href="result.dati_estratti.sito_web" target="_blank" class="text-blue-600 hover:underline">
                      {{ result.dati_estratti.sito_web }}
                    </a>
                  </p>
                  <p v-else class="text-gray-900">N/A</p>
                </div>
                
                <div class="mb-3">
                  <span class="text-sm font-semibold text-gray-600">Voto Medio:</span>
                  <div class="flex items-center gap-2 flex-wrap">
                    <div class="flex items-center gap-0.5">
                      <svg 
                        v-for="i in 5" 
                        :key="i"
                        class="w-5 h-5"
                        :class="i <= Math.round(result.dati_estratti.voto || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'"
                        fill="currentColor" 
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                    <span class="text-lg font-bold text-gray-900">{{ result.dati_estratti.voto || 'N/A' }}</span>
                    <span class="text-gray-600">({{ result.dati_estratti.recensioni || 0 }} recensioni)</span>
                    <a 
                      v-if="result.dati_estratti.google_place_id"
                      :href="`https://www.google.com/maps/place/?q=place_id:${result.dati_estratti.google_place_id}`"
                      target="_blank"
                      class="text-sm text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                      </svg>
                      Vedi recensioni su Google Maps
                    </a>
                  </div>
                </div>
                
                <div>
                  <span class="text-sm font-semibold text-gray-600">Coordinate:</span>
                  <p class="text-gray-900">
                    {{ result.dati_estratti.coordinate.lat ? `${result.dati_estratti.coordinate.lat}, ${result.dati_estratti.coordinate.lng}` : 'N/A' }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Orari Apertura -->
          <div v-if="result.dati_estratti.orari" class="bg-blue-50 p-4 rounded-lg">
            <h3 class="text-xl font-bold text-gray-900 mb-3">Orari Apertura</h3>
            <pre class="text-sm text-gray-700 whitespace-pre-wrap">{{ JSON.stringify(result.dati_estratti.orari, null, 2) }}</pre>
          </div>

          <!-- Prime 5 Immagini -->
          <div v-if="result.dati_estratti.prime_5_immagini && result.dati_estratti.prime_5_immagini.length > 0" class="bg-gray-50 p-4 rounded-lg">
            <h3 class="text-xl font-bold text-gray-900 mb-3">Prime 5 Immagini Profilo Google</h3>
            <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div v-for="(foto, index) in result.dati_estratti.prime_5_immagini" :key="index" class="relative">
                <img 
                  :src="foto" 
                  :alt="`Foto ${index + 1}`"
                  class="w-full h-32 object-cover rounded-lg border border-gray-200"
                  @error="handleImageError"
                />
                <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 text-center rounded-b-lg">
                  Foto {{ index + 1 }}
                </div>
              </div>
            </div>
          </div>
          <div v-else class="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 class="text-xl font-bold text-gray-900 mb-2">Prime 5 Immagini Profilo Google</h3>
            <p class="text-gray-600">Nessuna immagine disponibile. Verifica i log del server per dettagli.</p>
          </div>

          <!-- Ultime 5 Recensioni -->
          <div v-if="result.ultime_5_recensioni && Array.isArray(result.ultime_5_recensioni) && result.ultime_5_recensioni.length > 0" class="bg-yellow-50 p-4 rounded-lg mb-4">
            <h3 class="text-xl font-bold text-gray-900 mb-3">Ultime 5 Recensioni</h3>
            <div class="space-y-4">
              <div 
                v-for="(recensione, index) in result.ultime_5_recensioni" 
                :key="index"
                class="bg-white p-5 rounded-lg border border-yellow-200 shadow-sm"
              >
                <!-- Header Recensione: Autore e Voto -->
                <div class="flex items-start justify-between mb-3 pb-3 border-b border-gray-200">
                  <div class="flex items-center gap-3">
                    <!-- Avatar con foto profilo o placeholder -->
                    <div v-if="recensione.foto_profilo" class="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200">
                      <img 
                        :src="recensione.foto_profilo" 
                        :alt="recensione.autore"
                        class="w-full h-full object-cover"
                        @error="handleImageError"
                      />
                    </div>
                    <div v-else class="w-12 h-12 rounded-full bg-[#90c149] flex items-center justify-center text-white font-bold text-lg">
                      {{ recensione.autore && recensione.autore !== 'Anonimo' ? recensione.autore.charAt(0).toUpperCase() : '?' }}
                    </div>
                    <div>
                      <p class="font-bold text-gray-900 text-lg">
                        <a 
                          v-if="recensione.link_profilo" 
                          :href="recensione.link_profilo" 
                          target="_blank"
                          class="hover:text-[#90c149] transition-colors"
                        >
                          {{ recensione.autore || 'Anonimo' }}
                        </a>
                        <span v-else>{{ recensione.autore || 'Anonimo' }}</span>
                      </p>
                      <p class="text-xs text-gray-500">
                        {{ recensione.data ? new Date(recensione.data).toLocaleDateString('it-IT', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        }) : 'Data non disponibile' }}
                      </p>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <div class="flex items-center gap-0.5">
                      <svg 
                        v-for="i in 5" 
                        :key="i"
                        class="w-5 h-5"
                        :class="i <= (recensione.voto || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'"
                        fill="currentColor" 
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                    <span class="font-bold text-gray-900 text-lg">{{ recensione.voto || 'N/A' }}</span>
                  </div>
                </div>
                
                <!-- Testo Recensione -->
                <div class="mt-3">
                  <p class="text-gray-700 text-base leading-relaxed whitespace-pre-wrap">
                    {{ recensione.testo || 'Nessun testo disponibile per questa recensione.' }}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="bg-yellow-50 p-4 rounded-lg border border-yellow-200 mb-4">
            <h3 class="text-xl font-bold text-gray-900 mb-2">Ultime 5 Recensioni</h3>
            <div class="bg-red-50 border border-red-200 rounded-lg p-4 mb-3">
              <p class="text-red-800 font-semibold mb-2">
                ⚠️ <strong>Recensioni Complete Non Disponibili</strong>
              </p>
              <p class="text-red-700 text-sm mb-2">
                Per ottenere le <strong>recensioni complete</strong> (testo, autore, data) serve abilitare 
                <strong>Enterprise + Atmosphere SKU</strong> nel tuo account Google Cloud.
              </p>
              <p class="text-red-700 text-sm mb-3">
                <strong>Nota:</strong> Il rating e il numero di recensioni sono già disponibili (come vedi sopra), 
                ma per il <strong>testo completo delle recensioni</strong> serve lo SKU Enterprise.
              </p>
              <div class="bg-white p-3 rounded border border-red-200">
                <p class="text-sm font-semibold text-gray-800 mb-2">Cosa fare:</p>
                <ol class="text-sm text-gray-700 ml-4 list-decimal space-y-1">
                  <li>Vai su <a href="https://console.cloud.google.com/" target="_blank" class="text-blue-600 hover:underline">Google Cloud Console</a></li>
                  <li>Verifica se hai accesso a <strong>Enterprise SKU</strong> (potrebbe richiedere contatto con Google Sales)</li>
                  <li>Oppure contatta Google: <a href="https://mapsplatform.google.com/contact/" target="_blank" class="text-blue-600 hover:underline">https://mapsplatform.google.com/contact/</a></li>
                </ol>
              </div>
            </div>
            <p class="text-sm text-gray-600">
              <strong>Info Debug:</strong> Controlla la sezione qui sotto per vedere cosa restituisce l'API.
            </p>
          </div>

          <!-- Info Debug -->
          <div v-if="result.debug_info" class="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 class="text-lg font-bold text-gray-900 mb-3">🔍 Info Debug</h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span class="font-semibold text-gray-700">Foto trovate:</span>
                <span class="ml-2" :class="result.debug_info.photos_found > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.photos_found }}
                </span>
              </div>
              <div>
                <span class="font-semibold text-gray-700">URL foto recuperate:</span>
                <span class="ml-2" :class="result.debug_info.photos_urls_retrieved > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.photos_urls_retrieved }}
                </span>
              </div>
              <div>
                <span class="font-semibold text-gray-700">Recensioni trovate:</span>
                <span class="ml-2" :class="result.debug_info.reviews_found > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.reviews_found }}
                </span>
              </div>
              <div>
                <span class="font-semibold text-gray-700">Recensioni estratte:</span>
                <span class="ml-2" :class="result.debug_info.reviews_extracted > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.reviews_extracted }}
                </span>
              </div>
              <div v-if="result.debug_info.reviews_with_text !== undefined">
                <span class="font-semibold text-gray-700">Recensioni con testo:</span>
                <span class="ml-2" :class="result.debug_info.reviews_with_text > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.reviews_with_text }}
                </span>
              </div>
              <div>
                <span class="font-semibold text-gray-700">Place Details:</span>
                <span class="ml-2" :class="result.debug_info.has_place_details ? 'text-green-600' : 'text-red-600'">
                  {{ result.debug_info.place_details_status }}
                </span>
              </div>
            </div>
            <div v-if="result.debug_info.reviews_found === 0" class="mt-4 p-3 bg-red-100 border border-red-300 rounded">
              <p class="text-sm text-red-800 font-semibold mb-2">
                ⚠️ <strong>Recensioni Complete Non Disponibili</strong>
              </p>
              <p class="text-sm text-red-700 mb-2">
                Google Places API restituisce <strong>0 recensioni</strong> perché serve 
                <strong>Enterprise + Atmosphere SKU</strong> per il campo 'reviews'.
              </p>
              <p class="text-sm text-red-700 mb-2">
                <strong>Limiti attuali:</strong>
              </p>
              <ul class="text-sm text-red-700 mt-2 ml-4 list-disc">
                <li>✅ <strong>Rating medio</strong>: Disponibile (vedi sopra)</li>
                <li>✅ <strong>Numero recensioni</strong>: Disponibile (vedi sopra)</li>
                <li>❌ <strong>Testo recensioni</strong>: Richiede Enterprise SKU</li>
                <li>❌ <strong>Autore recensioni</strong>: Richiede Enterprise SKU</li>
                <li>❌ <strong>Data recensioni</strong>: Richiede Enterprise SKU</li>
              </ul>
              <p class="text-sm text-red-700 mt-3">
                <strong>Soluzione:</strong> Contatta Google per abilitare Enterprise SKU o usa un servizio alternativo.
              </p>
            </div>
            <div v-if="result.debug_info.photos_found > 0 && result.debug_info.photos_urls_retrieved === 0" class="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded">
              <p class="text-sm text-yellow-800">
                ⚠️ <strong>Foto trovate ma URL non recuperate.</strong> Verifica la funzione getPhotoUrls.
              </p>
            </div>
          </div>

          <!-- Risultato Import -->
          <div v-if="importResult" class="mt-6">
            <div v-if="importResult.success" class="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 class="text-lg font-bold text-green-800 mb-2">✅ Importazione Completata</h3>
              <p class="text-green-700 mb-2">{{ importResult.message }}</p>
              <div class="text-sm text-green-600">
                <p><strong>Cache ID:</strong> {{ importResult.cache_id }}</p>
                <p v-if="importResult.concessionario_id"><strong>Concessionario ID:</strong> {{ importResult.concessionario_id }}</p>
                <div class="mt-2">
                  <p><strong>Dati importati:</strong></p>
                  <ul class="list-disc ml-4">
                    <li>Rating: {{ importResult.dati_importati?.rating_medio || 'N/A' }}</li>
                    <li>Recensioni totali: {{ importResult.dati_importati?.numero_recensioni || 0 }}</li>
                    <li>Recensioni complete: {{ importResult.dati_importati?.recensioni_complete || 0 }}</li>
                    <li>Foto: {{ importResult.dati_importati?.foto_count || 0 }}</li>
                    <li>Orari: {{ importResult.dati_importati?.ha_orari ? 'Sì' : 'No' }}</li>
                  </ul>
                </div>
              </div>
            </div>
            <div v-else class="bg-red-50 border border-red-200 rounded-lg p-4">
              <h3 class="text-lg font-bold text-red-800 mb-2">❌ Errore Importazione</h3>
              <p class="text-red-700">{{ importResult.message || 'Errore sconosciuto' }}</p>
            </div>
          </div>

          <!-- Dati Raw (per debug) -->
          <details class="bg-gray-100 p-4 rounded-lg">
            <summary class="cursor-pointer font-semibold text-gray-700">Dati Raw (Debug)</summary>
            <pre class="mt-4 text-xs overflow-auto max-h-96">{{ JSON.stringify(result, null, 2) }}</pre>
          </details>
        </div>

        <div v-else class="text-center py-8">
          <div class="text-red-500 text-6xl mb-4">❌</div>
          <h3 class="text-xl font-semibold text-gray-800 mb-2">{{ result.message || 'Errore' }}</h3>
          <p class="text-gray-600">{{ result.status || 'ERROR' }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

const ragioneSociale = ref('GE MOTORS srl')
const loading = ref(false)
const importing = ref(false)
const result = ref<any>(null)
const importResult = ref<any>(null)

const testAPI = async () => {
  if (!ragioneSociale.value) return
  
  loading.value = true
  result.value = null
  
  try {
    // Usa API Legacy invece di New API
    const response = await $fetch('/api/google-places/reviews-legacy', {
      method: 'POST',
      body: {
        ragione_sociale: ragioneSociale.value
      }
    })
    
    // Adatta la risposta al formato atteso dalla pagina
    result.value = {
      success: response.success,
      ragione_sociale_ricercata: response.ragione_sociale,
      query_usata: 'API Legacy',
      dati_estratti: {
        ragione_sociale: response.nome || response.ragione_sociale,
        indirizzo_completo: response.indirizzo_completo,
        citta: response.comune,  // Città = comune
        provincia: response.comune,  // Provincia = quello che era città (invertito)
        regione: response.regione,
        cap: response.cap,
        telefono: response.telefono,
        sito_web: response.sito_web,
        voto: response.voto,
        recensioni: response.recensioni_totali,
        coordinate: response.coordinate,
        prime_5_immagini: response.prime_5_foto,
        orari: response.orari_apertura
      },
      ultime_5_recensioni: response.ultime_5_recensioni || []
    }
  } catch (error: any) {
    result.value = {
      success: false,
      message: error.message || 'Errore nella chiamata API',
      status: 'ERROR'
    }
  } finally {
    loading.value = false
  }
}

const importToDatabase = async () => {
  if (!ragioneSociale.value || !result.value || !result.value.success) return
  
  importing.value = true
  importResult.value = null
  
  try {
    const response = await $fetch('/api/google-places/import-gemotors', {
      method: 'POST',
      body: {
        ragione_sociale: ragioneSociale.value
      }
    })
    importResult.value = response
  } catch (error: any) {
    importResult.value = {
      success: false,
      message: error.message || 'Errore nell\'importazione',
      status: 'ERROR'
    }
  } finally {
    importing.value = false
  }
}

const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect width="200" height="200" fill="%23ddd"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EImmagine non disponibile%3C/text%3E%3C/svg%3E'
}
</script>
