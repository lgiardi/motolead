<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div class="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <NuxtLink to="/" class="text-gray-600 hover:text-[#90c149] font-medium">← ProntoMoto</NuxtLink>
        <h1 class="text-lg font-bold text-gray-900">Confronta moto</h1>
        <div class="w-24"></div>
      </div>
    </header>

    <div class="max-w-6xl mx-auto px-4 py-8">
      <h2 class="text-2xl md:text-3xl font-bold text-gray-900 mb-8">Confronta le schede tecniche</h2>

      <!-- Selezione moto -->
      <div v-if="motos.length < 2" class="text-center py-16">
        <p v-if="loading" class="text-gray-600">Caricamento...</p>
        <p v-else-if="error" class="text-red-600 mb-4">{{ error }}</p>
        <p v-else class="text-gray-600 mb-6">
          Seleziona da 2 a 4 moto dalle card (checkbox "Confronta") e clicca il pulsante in basso.
        </p>
        <NuxtLink to="/" class="inline-block bg-[#90c149] text-white px-6 py-3 rounded-lg hover:bg-[#7aa83f] transition-colors">
          ← Torna all'elenco
        </NuxtLink>
      </div>

      <!-- Confronto -->
      <div v-else class="space-y-6">
        <!-- Header con le moto (2-4) -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div
            v-for="(moto, idx) in motos"
            :key="moto?.id || idx"
            class="bg-white rounded-xl shadow-md p-4 border-2 border-gray-200"
          >
            <div class="aspect-square bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
              <img
                v-if="getMotoImage(moto)"
                :src="getMotoImage(moto)"
                :alt="`${moto.marca} ${moto.modello}`"
                class="w-full h-full object-contain"
                style="filter: grayscale(1) contrast(1.8) brightness(0.5);"
              />
              <span v-else class="text-4xl text-gray-400">🏍️</span>
            </div>
            <h2 class="text-base font-bold text-gray-900">{{ moto.marca }} {{ moto.allestimento || moto.modello }}</h2>
            <p class="text-sm font-semibold text-[#90c149] mt-1">
              {{ moto.prezzo ? `€ ${moto.prezzo.toLocaleString('it-IT')}` : 'Prezzo su richiesta' }}
            </p>
            <NuxtLink :to="getMotoLink(moto)" class="text-xs text-gray-500 hover:text-[#90c149] mt-1 inline-block">
              Vedi scheda →
            </NuxtLink>
          </div>
        </div>

        <!-- Tabella confronto schede tecniche -->
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
          <div class="px-6 py-4 bg-gray-100 border-b">
            <h3 class="text-lg font-bold text-gray-900">Scheda tecnica a confronto</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[600px]">
              <tbody>
                <tr v-for="row in specRows" :key="row.key" class="border-b border-gray-100">
                  <td class="px-4 py-3 text-sm font-medium text-gray-600 bg-gray-50 w-40">{{ row.label }}</td>
                  <td v-for="(moto, idx) in motos" :key="idx" class="px-4 py-3 text-sm text-gray-900">
                    {{ formatValue(moto, row) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="flex justify-center">
          <NuxtLink to="/" class="bg-[#90c149] text-white px-6 py-3 rounded-lg hover:bg-[#7aa83f] transition-colors">
            ← Confronta altre moto
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Confronta moto - ProntoMoto' })

const route = useRoute()

const motos = ref<any[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

// Definizione righe scheda tecnica: key, label, formatter opzionale
const specRows = [
  { key: 'cilindrata', label: 'Cilindrata', suffix: ' cc' },
  { key: 'potenza', label: 'Potenza', suffix: ' CV' },
  { key: 'alimentazione', label: 'Alimentazione' },
  { key: 'trasmissione', label: 'Trasmissione' },
  { key: 'rapporti', label: 'Rapporti' },
  { key: 'frizione', label: 'Frizione' },
  { key: 'pesoASecco', label: 'Peso a secco', suffix: ' kg' },
  { key: 'lunghezza', label: 'Lunghezza', suffix: ' mm', format: 'length' },
  { key: 'altezza', label: 'Altezza', suffix: ' mm', format: 'length' },
  { key: 'frenoAnteriore', label: 'Freno anteriore' },
  { key: 'frenoPosteriore', label: 'Freno posteriore' },
  { key: 'abs', label: 'ABS' },
  { key: 'ruotaAnteriore', label: 'Ruota anteriore' },
  { key: 'ruotaPosteriore', label: 'Ruota posteriore' },
  { key: 'tipoRuote', label: 'Tipo ruote' },
  { key: 'colore', label: 'Colore' },
  { key: 'capacitaSerbatoio', label: 'Serbatoio', suffix: ' L' },
  { key: 'consumo', label: 'Consumo', suffix: ' L/100km' }
]

function formatValue(moto: any, row: any): string {
  const val = moto?.[row.key]
  if (val === null || val === undefined || val === '') return 'N/A'
  if (row.format === 'length') {
    const num = Number(val)
    const mm = num < 10 ? Math.round(num * 1000) : Math.round(num)
    return `${mm} mm`
  }
  return String(val) + (row.suffix || '')
}

function getMotoImage(moto: any): string {
  if (!moto) return ''
  return moto.immagineCopertina || moto.immagineUrl || (moto.immaginiGallery?.[0]) || ''
}

function getMotoLink(moto: any): string {
  if (!moto?.id) return '/'
  const cat = (moto.categoria || 'moto').toLowerCase().replace(/\s+/g, '-')
  const slug = [moto.marca, moto.modello].filter(Boolean).map((s: string) => s.toLowerCase().replace(/\s+/g, '-')).join('-')
  return `/${cat}/${slug || 'moto'}?id=${moto.id}`
}

async function fetchMoto(id: string): Promise<any> {
  if (!id) return null
  try {
    const data = await $fetch('/api/motos/by-slug', {
      method: 'POST',
      body: { id }
    })
    return data
  } catch (e) {
    console.error('Errore fetch moto:', id, e)
    return null
  }
}

onMounted(async () => {
  const ids: string[] = []
  for (let i = 1; i <= 4; i++) {
    const id = route.query[`id${i}`] as string
    if (id) ids.push(id)
  }

  if (ids.length < 2) {
    loading.value = false
    error.value = 'Servono almeno due ID moto (id1, id2 … id4) nei parametri.'
    return
  }

  loading.value = true
  error.value = null
  try {
    const results = await Promise.all(ids.map((id) => fetchMoto(id)))
    motos.value = results.filter(Boolean)
    if (motos.value.length < 2) {
      error.value = 'Alcune moto non sono state trovate.'
    }
  } catch (e) {
    error.value = 'Errore nel caricamento delle moto.'
  } finally {
    loading.value = false
  }
})
</script>
