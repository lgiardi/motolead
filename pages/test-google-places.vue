<template>
  <div class="min-h-screen bg-gray-50 py-8 px-4">
    <div class="max-w-4xl mx-auto">
      <h1 class="text-3xl font-bold text-gray-900 mb-6">🧪 Test Google Places API</h1>
      
      <div class="bg-white rounded-lg shadow p-6 mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Inserisci la ragione sociale del concessionario:
        </label>
        <div class="flex gap-2">
          <input
            v-model="ragioneSociale"
            type="text"
            placeholder="Es: AURELI MOTO S.R.L."
            class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
            @keyup.enter="testAPI"
          />
          <button
            @click="testAPI"
            :disabled="loading || !ragioneSociale"
            class="px-6 py-2 bg-[#90c149] text-white rounded-lg font-semibold hover:bg-[#7aa83f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {{ loading ? 'Caricamento...' : 'Test' }}
          </button>
        </div>
      </div>

      <!-- Risultato -->
      <div v-if="result" class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4">Risultato:</h2>
        
        <div v-if="result.success" class="space-y-4">
          <div class="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p class="text-green-800 font-semibold">✅ Business trovato su Google Places!</p>
          </div>
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 class="font-semibold text-gray-700 mb-2">Informazioni Base</h3>
              <div class="space-y-2 text-sm">
                <p><span class="font-medium">Nome:</span> {{ result.nome }}</p>
                <p><span class="font-medium">Place ID:</span> <code class="bg-gray-100 px-2 py-1 rounded">{{ result.google_place_id }}</code></p>
              </div>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-700 mb-2">Recensioni</h3>
              <div class="space-y-2 text-sm">
                <div class="flex items-center gap-2">
                  <div class="flex items-center gap-0.5">
                    <svg 
                      v-for="i in 5" 
                      :key="i"
                      class="w-5 h-5"
                      :class="i <= Math.round(result.rating_medio || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'"
                      fill="currentColor" 
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>
                  <span class="font-medium">{{ result.rating_medio?.toFixed(1) || '0.0' }}</span>
                  <span class="text-gray-500">({{ result.numero_recensioni }} recensioni)</span>
                </div>
                <a 
                  v-if="result.link_google_maps"
                  :href="result.link_google_maps"
                  target="_blank"
                  class="text-blue-600 hover:underline text-xs"
                >
                  Vedi su Google Maps →
                </a>
              </div>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-700 mb-2">Contatti</h3>
              <div class="space-y-2 text-sm">
                <p v-if="result.telefono">
                  <span class="font-medium">Telefono:</span> {{ result.telefono }}
                </p>
                <p v-else class="text-gray-400">Telefono: non disponibile</p>
                
                <p v-if="result.email">
                  <span class="font-medium">Email:</span> {{ result.email }}
                </p>
                <p v-else class="text-gray-400">Email: non disponibile</p>
                
                <p v-if="result.sito_web">
                  <span class="font-medium">Sito Web:</span> 
                  <a :href="result.sito_web" target="_blank" class="text-blue-600 hover:underline">{{ result.sito_web }}</a>
                </p>
                <p v-else class="text-gray-400">Sito Web: non disponibile</p>
              </div>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-700 mb-2">Indirizzo</h3>
              <div class="space-y-2 text-sm">
                <p><span class="font-medium">Indirizzo completo:</span> {{ result.indirizzo_completo }}</p>
                <p v-if="result.cap"><span class="font-medium">CAP:</span> {{ result.cap }}</p>
                <p v-if="result.coordinate.lat">
                  <span class="font-medium">Coordinate:</span> 
                  {{ result.coordinate.lat?.toFixed(6) }}, {{ result.coordinate.lng?.toFixed(6) }}
                </p>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else class="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p class="text-red-800 font-semibold">❌ Business non trovato</p>
          <p class="text-red-600 text-sm mt-2">{{ result.message }}</p>
          <p class="text-gray-500 text-xs mt-2">Status: {{ result.status }}</p>
        </div>
      </div>

      <!-- Esempi -->
      <div class="mt-6 bg-white rounded-lg shadow p-6">
        <h2 class="text-lg font-semibold text-gray-900 mb-3">Esempi di ragioni sociali da testare:</h2>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="example in esempi"
            :key="example"
            @click="ragioneSociale = example; testAPI()"
            class="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors"
          >
            {{ example }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const ragioneSociale = ref('')
const loading = ref(false)
const result = ref<any>(null)

const esempi = [
  'AURELI MOTO S.R.L.',
  'GEMOTORS',
  'TECNOMOTO',
  'FLORENZI S.R.L.'
]

const testAPI = async () => {
  if (!ragioneSociale.value) return
  
  loading.value = true
  result.value = null
  
  try {
    const response = await $fetch('/api/google-places/test', {
      params: {
        ragione_sociale: ragioneSociale.value
      }
    })
    result.value = response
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
</script>
