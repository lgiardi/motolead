<template>
  <div class="min-h-screen bg-gray-50 py-8 px-4">
    <div class="max-w-6xl mx-auto">
      <h1 class="text-3xl font-bold text-gray-900 mb-6">📝 Test Recensioni Google Places API Legacy</h1>
      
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
            {{ loading ? 'Caricamento...' : 'Estrai Recensioni' }}
          </button>
        </div>
        <p class="text-xs text-gray-500 mt-2">
          ⚠️ Usa Google Places API Legacy (non richiede Enterprise SKU)
        </p>
      </div>

      <!-- Risultato -->
      <div v-if="result" class="bg-white rounded-lg shadow p-6">
        <div v-if="result.success" class="space-y-6">
          <div class="border-b pb-4">
            <h2 class="text-2xl font-bold text-green-600 mb-2">✅ Recensioni Estratte con Successo</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <p class="text-gray-600">
                  <strong>Ragione sociale:</strong> {{ result.ragione_sociale }}
                </p>
                <p class="text-gray-600">
                  <strong>Place ID:</strong> {{ result.place_id }}
                </p>
                <p class="text-gray-600">
                  <strong>Recensioni trovate:</strong> {{ result.ultime_5_recensioni?.length || 0 }}
                </p>
              </div>
              <div class="bg-gray-50 p-3 rounded">
                <p class="text-sm font-semibold text-gray-700 mb-2">Dati Geografici:</p>
                <p class="text-sm text-gray-600">
                  <strong>Indirizzo:</strong> {{ result.indirizzo_completo || 'N/A' }}
                </p>
                <p class="text-sm text-gray-600">
                  <strong>Regione:</strong> {{ result.regione || 'N/A' }}
                </p>
                <p class="text-sm text-gray-600">
                  <strong>Provincia:</strong> {{ result.provincia || 'N/A' }}
                </p>
                <p class="text-sm text-gray-600">
                  <strong>Comune:</strong> {{ result.comune || 'N/A' }}
                </p>
                <p class="text-sm text-gray-600">
                  <strong>CAP:</strong> {{ result.cap || 'N/A' }}
                </p>
              </div>
            </div>
          </div>

          <!-- Recensioni -->
          <div v-if="result.ultime_5_recensioni && result.ultime_5_recensioni.length > 0" class="space-y-4">
            <h3 class="text-xl font-bold text-gray-900 mb-3">Ultime 5 Recensioni</h3>
            <div 
              v-for="(recensione, index) in result.ultime_5_recensioni" 
              :key="index"
              class="bg-yellow-50 p-5 rounded-lg border border-yellow-200 shadow-sm"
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
          
          <div v-else class="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
            <p class="text-gray-700">Nessuna recensione disponibile per questo business.</p>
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
const result = ref<any>(null)

const testAPI = async () => {
  if (!ragioneSociale.value) return
  
  loading.value = true
  result.value = null
  
  try {
    const response = await $fetch('/api/google-places/reviews-legacy', {
      method: 'POST',
      body: {
        ragione_sociale: ragioneSociale.value
      }
    })
    result.value = response
  } catch (error: any) {
    result.value = {
      success: false,
      message: error.message || 'Errore nella chiamata API',
      status: 'ERROR',
      ultime_5_recensioni: []
    }
  } finally {
    loading.value = false
  }
}

const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect width="200" height="200" fill="%23ddd"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EImmagine non disponibile%3C/text%3E%3C/svg%3E'
}
</script>
