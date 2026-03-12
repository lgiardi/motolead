<template>
  <div 
    :data-moto-id="moto._id || moto.id"
    :class="[
      'rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border-2 border-black hover:border-[#90c149]',
      cittaSelezionata && moto.concessionari?.some(c => c.citta === cittaSelezionata) 
        ? 'bg-green-50 border-2 border-[#90c149]' 
        : 'bg-white'
    ]"
    @click="onCardClick"
  >
    <!-- Immagine con logo sopra -->
    <div class="relative">
      <!-- Logo sopra l'immagine -->
      <div class="absolute top-4 left-4 right-4 z-10 flex justify-center">
        <img 
          v-if="moto.logo_marca"
          :src="moto.logo_marca"
          :alt="`Logo ${moto.marca}`"
          class="h-12 md:h-14"
          :loading="isAboveFold ? 'eager' : 'lazy'"
          :fetchpriority="isAboveFold ? 'high' : 'low'"
          decoding="async"
        />
      </div>
      
      <!-- Immagine -->
      <div 
        class="aspect-square cursor-pointer bg-center bg-no-repeat bg-contain relative" 
        @click="onCardClick"
      >
        <!-- Immagine con tag img -->
        <img 
          v-if="getCardImage(moto)"
          :src="getCardImage(moto)" 
          :alt="`${moto.marca} ${moto.modello}`"
          class="w-full h-full object-contain"
          :loading="isAboveFold ? 'eager' : 'lazy'"
          :fetchpriority="isAboveFold ? 'high' : 'low'"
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
          @click.stop.prevent="emit('prev-image', moto)"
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
          @click.stop.prevent="emit('next-image', moto)"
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
          {{ moto.marca }}{{ moto.allestimento ? ' ' + moto.allestimento : '' }}
        </h3>
        
        <div class="text-2xl font-bold text-gray-900">
          {{ moto.prezzo ? `€${moto.prezzo.toLocaleString()}` : 'Prezzo su richiesta' }}
        </div>
        <div v-if="moto.prezzo && rataMensile" class="inline-block px-3 py-1.5 bg-black text-white text-sm font-medium rounded-lg mt-2">
          € {{ rataMensile }}/mese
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
      
      <!-- Badge stati consegna e Test ride: dati da moto_concessionari (moto.concessionari) -->
      <div v-if="cittaSelezionata && moto.concessionari?.some(c => c.citta === cittaSelezionata)" class="mb-3 flex flex-wrap gap-2">
        <div v-if="statiConsegna.pronta > 0" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
          </svg>
          In pronta consegna ({{ statiConsegna.pronta }})
        </div>
        <div v-if="testRideInCitta > 0" class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
          </svg>
          Test ride ({{ testRideInCitta }})
        </div>
        <div v-if="statiConsegna.inArrivo > 0" class="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">
          In arrivo ({{ statiConsegna.inArrivo }})
        </div>
        <div v-if="statiConsegna.ordinabili > 0" class="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">
          Ordinabili ({{ statiConsegna.ordinabili }})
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
                Disponibile in {{ cittaSelezionata }}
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
      
      <!-- Checkbox Aggiungi ai preferiti e Confronta -->
      <div class="flex gap-3 mb-4">
        <label
          class="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 border-2 rounded-xl cursor-pointer transition-all border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50"
        >
          <span class="inline-flex w-5 h-5 rounded border-2 border-current flex items-center justify-center shrink-0"></span>
          <span class="text-sm font-medium">Preferiti</span>
        </label>
        <label
          class="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 border-2 rounded-xl cursor-pointer transition-all"
          :class="[
            isInCompare ? 'border-[#90c149] bg-green-50 text-[#90c149]' : 'border-gray-300 text-gray-700 hover:border-gray-400 hover:bg-gray-50',
            !canAddToCompare && !isInCompare ? 'opacity-50 cursor-not-allowed' : ''
          ]"
          @click.stop.prevent="onCompareClick"
        >
          <input
            type="checkbox"
            class="sr-only"
            :checked="isInCompare"
            :disabled="!canAddToCompare && !isInCompare"
          />
          <span class="inline-flex w-5 h-5 rounded border-2 border-current flex items-center justify-center shrink-0">
            <svg v-if="isInCompare" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
          </span>
          <span class="text-sm font-medium">Confronta</span>
        </label>
      </div>
      
      <!-- CTA Chiedi info ai venditori: nero con bordo verde -->
      <button 
        @click="onCtaClick"
        class="w-full bg-black text-white border-2 border-[#90c149] py-3 px-4 rounded-xl text-sm font-semibold hover:bg-gray-900 transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
        </svg>
        {{ ctaText }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  moto: any
  cittaSelezionata: string
  getCardImage: (moto: any) => string
  getMotoImages: (moto: any) => string[]
  getConcessionariInCitta: (moto: any, citta: string) => number
  getStatiConsegnaInCitta?: (moto: any, citta: string) => { pronta: number; ordinabili: number; inArrivo: number }
  isAboveFold?: boolean
  isInCompare?: boolean
  canAddToCompare?: boolean
}>()

// Rata indicativa: 0% anticipo, 7% TAEG, 60 mesi (5 anni)
const rataMensile = computed(() => {
  const prezzo = props.moto?.prezzo
  if (!prezzo || prezzo <= 0) return null
  const r = 0.07 / 12
  const n = 60
  const rata = prezzo * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
  return Math.round(rata).toLocaleString('it-IT')
})

const emit = defineEmits<{
  open: [moto: any]
  'prev-image': [moto: any]
  'next-image': [moto: any]
  compare: [moto: any]
  'toggle-compare': [moto: any]
  'toggle-preferiti': [moto: any]
}>()

const onCompareClick = (e: Event) => {
  e.preventDefault()
  if (!props.canAddToCompare && !props.isInCompare) return
  emit('toggle-compare', props.moto)
}

const statiConsegna = computed(() => {
  if (!props.cittaSelezionata || !props.getStatiConsegnaInCitta) return { pronta: 0, ordinabili: 0, inArrivo: 0 }
  return props.getStatiConsegnaInCitta(props.moto, props.cittaSelezionata)
})

const breakdownStati = computed(() => {
  const s = statiConsegna.value
  const parts = []
  if (s.pronta) parts.push(`${s.pronta} pronta`)
  if (s.ordinabili) parts.push(`${s.ordinabili} ordinabili`)
  if (s.inArrivo) parts.push(`${s.inArrivo} in arrivo`)
  return parts.length ? ` · ${parts.join(' · ')}` : ''
})

// Conteggio da moto.concessionari (API → moto_concessionari.test_ride)
const testRideInCitta = computed(() => {
  if (!props.cittaSelezionata || !props.moto?.concessionari) return 0
  const cittaNorm = props.cittaSelezionata.trim().toLowerCase()
  return props.moto.concessionari.filter(c => {
    const matchCitta = (c.citta || '').trim().toLowerCase() === cittaNorm
    const offreTestRide = c.test_ride === true || c.test_ride === 'true'
    return matchCitta && offreTestRide
  }).length
})

const ctaText = computed(() => {
  if (props.cittaSelezionata) {
    const n = props.getConcessionariInCitta(props.moto, props.cittaSelezionata)
    if (statiConsegna.value.pronta > 0) {
      return `Chiedi info a ${n} venditori di ${props.cittaSelezionata} – Disponibili subito!`
    }
    return `Chiedi info a ${n} venditori di ${props.cittaSelezionata}`
  }
  return 'Chiedi info ai venditori'
})

const onCardClick = () => {
  // Permetti sempre l'apertura: nella scheda moto l'utente può selezionare la città
  emit('open', props.moto)
}

const onCtaClick = (e: Event) => {
  e.stopPropagation()
  onCardClick()
}
</script>
