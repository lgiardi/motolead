<template>
  <MotoDetailModal :open="isModal" :title="modalTitle" :logo-url="marcaLogoUrl" @close="handleModalClose">
    <div class="min-h-screen w-full bg-white">
      <HeaderMenu v-if="!isModal" />

      <div v-if="loading" class="text-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-[#90c149] mx-auto mb-4"></div>
        <p class="text-lg text-gray-600 font-bold">Caricamento moto...</p>
      </div>

      <div v-else-if="error" class="text-center py-12">
        <div class="text-red-600 text-lg font-semibold mb-3">{{ error }}</div>
        <button
          class="bg-[#90c149] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#7aa83f]"
          @click="handleModalClose"
        >
          Torna alla lista
        </button>
      </div>

      <div v-else-if="moto" class="w-full">
        <!-- Gallery -->
        <ImageGallery
          v-if="modalReady && tutteLeImmagini?.length > 0"
          :key="`gallery-${moto._id}-${tutteLeImmagini.length}`"
          :images="tutteLeImmagini"
          :initial-index="currentImageIndex"
          height="500px"
          :show-navigation="true"
          :show-dots="true"
          :auto-play="false"
          :show-thumbnails="true"
          @image-click="openImageModal"
          @index-change="handleGalleryIndexChange"
        />
        <div v-else-if="!modalReady" class="bg-gray-100 flex items-center justify-center h-96">
          <div class="text-center">
            <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[#90c149] mx-auto mb-3"></div>
            <p class="text-gray-600 text-sm">Caricamento galleria...</p>
          </div>
        </div>
        <div v-else class="bg-gray-200 flex items-center justify-center h-96">
          <div class="text-center">
            <div class="text-6xl mb-4">🏍️</div>
            <p class="text-gray-600">Nessuna immagine disponibile</p>
          </div>
        </div>

        <!-- Info principali -->
        <div class="w-full bg-white px-4 py-6">
          <div class="max-w-4xl mx-auto">
            <div class="text-center mb-4">
              <div class="flex items-center justify-center gap-3">
                <img
                  v-if="marcaLogoUrl"
                  :src="marcaLogoUrl"
                  :alt="`Logo ${moto.marca}`"
                  class="h-10 w-auto object-contain"
                  loading="lazy"
                  decoding="async"
                />
                <h1 class="text-3xl md:text-5xl font-bold text-gray-900">{{ moto.marca }} {{ moto.modello }}</h1>
              </div>
              <p v-if="moto.allestimento" class="text-lg md:text-2xl text-gray-600">{{ moto.allestimento }}</p>
            </div>

            <div class="flex flex-wrap gap-2 justify-center mb-6">
              <span v-if="moto.categoria" class="bg-[#90c149] text-white px-3 py-1 rounded-full text-sm font-medium">{{ moto.categoria }}</span>
              <span v-if="moto.cilindrata" class="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">{{ moto.cilindrata }} cc</span>
              <span v-if="moto.pesoASecco" class="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">{{ moto.pesoASecco }} kg</span>
            </div>

            <div v-if="moto.prezzo" class="text-center mb-6">
              <div class="text-3xl md:text-4xl font-bold text-gray-900">€ {{ moto.prezzo.toLocaleString() }}</div>
            </div>

            <!-- Hero CTA: scroll ai venditori + form ProntoMoto -->
            <div class="text-center mb-6 space-y-3">
              <button
                @click="scrollToConcessionari"
                class="w-full max-w-md mx-auto bg-black text-white border-2 border-[#90c149] py-4 px-6 rounded-xl text-base font-semibold hover:bg-gray-900 transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
                Chiedi informazioni ai venditori
              </button>
              <button
                @click="showProntoMotoModal = true"
                class="w-full max-w-md mx-auto bg-[#90c149] text-white border-2 border-black py-3 px-6 rounded-xl text-base font-semibold hover:bg-[#7aa83f] transition-colors flex items-center justify-center gap-2"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                Richiedi proposta ProntoMoto
              </button>
            </div>

            <!-- Checkbox confronto -->
            <div class="flex justify-center mb-6">
              <label
                class="inline-flex items-center gap-2 py-2.5 px-4 border-2 rounded-xl cursor-pointer transition-all"
                :class="[
                  isInCompareMoto ? 'border-[#90c149] bg-green-50 text-[#90c149]' : 'border-gray-300 text-gray-700 hover:border-gray-400',
                  !canAddToCompareMoto && !isInCompareMoto ? 'opacity-50 cursor-not-allowed' : ''
                ]"
                @click.prevent="onToggleCompareMoto"
              >
                <span class="inline-flex w-5 h-5 rounded border-2 border-current flex items-center justify-center shrink-0">
                  <svg v-if="isInCompareMoto" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
                </span>
                <span class="text-sm font-medium">Aggiungi al confronto</span>
              </label>
            </div>

            <!-- Dove acquistarla: filtro provincia + stock aggregato (no lista venditori) -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-2 text-center">Scegli la provincia di ritiro</label>
              <select
                v-model="geoSelezionata"
                @change="onGeoChange"
                class="w-full max-w-md mx-auto p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#90c149] focus:border-transparent block"
              >
                <option value="">Tutta Italia</option>
                <option v-for="p in tutteLeProvince" :key="p.label" :value="p.label">{{ p.label }} ({{ p.count }})</option>
              </select>
            </div>

            <div v-if="geoSelezionata" class="max-w-md mx-auto mb-6">
              <div class="p-3 bg-green-50 border border-green-200 rounded-lg text-center">
                <p class="text-sm text-green-800 font-semibold mb-2">{{ geoSelezionata }}</p>
                <div class="flex flex-wrap justify-center gap-2">
                  <span v-if="concessionariPronta.length > 0" class="inline-flex items-center gap-1 px-2.5 py-1 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                    In pronta consegna ({{ concessionariPronta.length }})
                  </span>
                  <span v-if="concessionariInArrivo.length > 0" class="inline-flex items-center px-2.5 py-1 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">In arrivo ({{ concessionariInArrivo.length }})</span>
                  <span v-if="concessionariOrdinabili.length > 0" class="inline-flex items-center px-2.5 py-1 bg-black text-white border-2 border-[#90c149] rounded-full text-xs font-medium">Su ordinazione ({{ concessionariOrdinabili.length }})</span>
                  <span v-if="concessionariFiltrati.length > 0 && !concessionariPronta.length && !concessionariInArrivo.length && !concessionariOrdinabili.length" class="text-sm text-gray-600">{{ concessionariFiltrati.length }} venditori</span>
                </div>
              </div>
            </div>
            <div v-else class="max-w-md mx-auto mb-6">
              <p class="text-sm text-gray-500 text-center">Seleziona una provincia per vedere la disponibilità</p>
            </div>

            <!-- Specifiche tecniche -->
            <div class="text-center mb-6">
              <button
                @click="showTechSpecsModal = true"
                class="bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-semibold text-base hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 mx-auto"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                Specifiche Tecniche
              </button>
            </div>
          </div>
        </div>

        <!-- Blocco autorevole: non la lista, ma il valore ProntoMoto -->
        <div id="concessionari" class="w-full bg-gradient-to-b from-gray-50 to-white py-12 md:py-16">
          <div class="max-w-2xl mx-auto px-4 text-center">
            <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#90c149]/10 text-[#90c149] mb-6">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
            </div>
            <h2 class="text-2xl md:text-3xl font-bold text-gray-900 mb-3">Non siamo un elenco. Siamo il tuo unico contatto.</h2>
            <p class="text-gray-600 text-lg mb-6 leading-relaxed">
              I nostri concessionari partner hanno questa moto. Tu ci dici cosa cerchi: noi confrontiamo le offerte e ti facciamo avere la proposta più adatta, senza dover contattare dieci venditori.
            </p>
            <template v-if="concessionariFiltrati && concessionariFiltrati.length > 0">
              <div class="flex flex-wrap justify-center gap-3 mb-8">
                <span v-if="concessionariPronta.length > 0" class="inline-flex items-center gap-1.5 px-4 py-2 bg-white border-2 border-[#90c149] rounded-full text-sm font-semibold text-gray-900">
                  <svg class="w-4 h-4 text-[#90c149]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                  {{ concessionariPronta.length }} in pronta consegna
                </span>
                <span v-if="concessionariInArrivo.length > 0" class="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-amber-300 rounded-full text-sm font-medium text-amber-800">{{ concessionariInArrivo.length }} in arrivo</span>
                <span v-if="concessionariOrdinabili.length > 0" class="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-300 rounded-full text-sm font-medium text-gray-700">{{ concessionariOrdinabili.length }} su ordinazione</span>
              </div>
              <p class="text-sm text-gray-500 mb-8" v-if="geoSelezionata">In {{ geoSelezionata }}</p>
            </template>
            <button
              @click="showContactModal = true"
              class="w-full max-w-md mx-auto bg-black text-white border-2 border-[#90c149] py-4 px-8 rounded-xl text-lg font-semibold hover:bg-gray-900 transition-colors shadow-lg flex items-center justify-center gap-2"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
              Richiedi la tua proposta
            </button>
            <p class="text-xs text-gray-400 mt-4">Un nostro incaricato ti ricontatterà entro 24 ore.</p>
          </div>
        </div>

        <!-- Sticky CTA mobile -->
        <div class="fixed bottom-0 left-0 right-0 z-40 md:hidden p-4 bg-white border-t border-gray-200 shadow-lg">
          <button
            @click="showContactModal = true"
            class="w-full bg-black text-white border-2 border-[#90c149] py-3 px-4 rounded-xl font-semibold text-base hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
            Richiedi informazioni a ProntoMoto
          </button>
        </div>
        <div class="h-20 md:hidden" aria-hidden="true"></div>
      </div>

      <div v-else class="text-center py-12">
        <div class="text-6xl mb-4">❌</div>
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Moto non trovata</h2>
        <p class="text-gray-600 mb-6">La moto che stai cercando non è disponibile</p>
        <NuxtLink to="/" class="bg-[#90c149] text-white px-6 py-3 rounded-lg hover:bg-[#7aa83f]">← Torna all'elenco</NuxtLink>
      </div>

      <!-- Modal Specifiche Tecniche -->
      <TechSpecsModal v-if="showTechSpecsModal && moto" :moto="moto" @close="showTechSpecsModal = false" />

      <!-- Modal ingrandimento immagini -->
      <div v-if="showImageModal && modalImages?.length" class="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" @click.self="closeImageModal">
        <div class="relative max-w-4xl max-h-[90vh] w-full">
          <button @click="closeImageModal" class="absolute top-4 right-4 bg-white bg-opacity-20 text-white p-2 rounded-full hover:bg-opacity-30 z-10">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
          <button v-if="modalImageIndex > 0" @click="modalImageIndex--" class="absolute left-4 top-1/2 -translate-y-1/2 bg-white bg-opacity-20 text-white p-3 rounded-full hover:bg-opacity-30 z-10">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>
          </button>
          <button v-if="modalImageIndex < modalImages.length - 1" @click="modalImageIndex++" class="absolute right-4 top-1/2 -translate-y-1/2 bg-white bg-opacity-20 text-white p-3 rounded-full hover:bg-opacity-30 z-10">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
          </button>
          <img :src="modalImages[modalImageIndex]" :alt="`${moto?.marca} ${moto?.modello}`" class="max-w-full max-h-[90vh] object-contain mx-auto rounded-lg" @click.stop />
          <div v-if="modalImages.length > 1" class="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            <button v-for="(_, i) in modalImages" :key="i" @click="modalImageIndex = i" :class="['w-2 h-2 rounded-full', modalImageIndex === i ? 'bg-white' : 'bg-white bg-opacity-50']"></button>
          </div>
        </div>
      </div>

      <!-- Modal contatto ProntoMoto -->
      <ProntoMotoContactModal :is-open="showContactModal" :moto="moto" @close="showContactModal = false" @sent="showContactModal = false" />
    </div>
  </MotoDetailModal>
</template>

<script setup lang="ts">
import HeaderMenu from '@/components/HeaderMenu.vue'
import MotoDetailModal from '@/components/MotoDetailModal.vue'
import ImageGallery from '@/components/ImageGallery.vue'
import ProntoMotoContactModal from '@/components/ProntoMotoContactModal.vue'

interface Concessionario {
  _id?: string
  citta?: string
  provincia?: string
  comune?: string
  stato_consegna?: string
}

interface Moto {
  _id?: string
  id?: string
  marca: string
  modello: string
  allestimento?: string
  categoria?: string
  prezzo?: number
  cilindrata?: number
  pesoASecco?: number
  immagineCopertina?: string
  immaginiGallery?: string[]
  concessionari?: Concessionario[]
  logo_marca?: string
  logoMarca?: string
  potenza?: number
  alimentazione?: string
  trasmissione?: string
  rapporti?: string
  frizione?: string
  lunghezza?: number
  altezza?: number
  frenoAnteriore?: string
  frenoPosteriore?: string
  abs?: string
  ruotaAnteriore?: string
  ruotaPosteriore?: string
  tipoRuote?: string
  colore?: string
  capacitaSerbatoio?: number
  consumo?: number
}

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref<string | null>(null)
const moto = ref<Moto | null>(null)
const currentImageIndex = ref(0)
const showImageModal = ref(false)
const modalImageIndex = ref(0)
const showContactModal = ref(false)
const showTechSpecsModal = ref(false)
/** Valore mostrato nel select (provincia o, in assenza, città — allineato alla lista home). */
const geoSelezionata = ref<string>('')
const forceModalClosed = ref(false)
const modalReady = ref(false)

const isModal = computed(() => route.query.modal === 'true' && !forceModalClosed.value)
const modalTitle = computed(() => moto.value ? `${moto.value.marca} ${moto.value.modello}` : 'Dettaglio moto')

const marcaLogoUrl = computed(() => {
  const v = moto.value
  return v?.logo_marca || v?.logoMarca || ''
})

const { toggleCompare, isInCompare, canAddMore } = useCompareMotos()
const motoIdStr = computed(() => String(moto.value?._id || moto.value?.id || ''))
const isInCompareMoto = computed(() => isInCompare(motoIdStr.value))
const canAddToCompareMoto = computed(() => isInCompareMoto.value || canAddMore())
const onToggleCompareMoto = () => {
  if (!motoIdStr.value || (!canAddToCompareMoto && !isInCompareMoto)) return
  toggleCompare(motoIdStr.value)
}

const handleModalClose = () => {
  forceModalClosed.value = true
  if (typeof window !== 'undefined' && window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}

const tutteLeImmagini = computed(() => {
  const immagini: string[] = []
  const v = moto.value
  if (v?.immagineCopertina && !immagini.includes(v.immagineCopertina)) immagini.push(v.immagineCopertina)
  const gallery = v?.immaginiGallery
  if (Array.isArray(gallery)) {
    gallery.forEach(img => { if (img && typeof img === 'string' && !immagini.includes(img)) immagini.push(img) })
  }
  if (immagini.length === 0 && Array.isArray(v?.concessionari)) {
    v.concessionari.forEach(c => {
      const url = (c as any)?.foto_principale || (c as any)?.immagineUrl
      if (url && !immagini.includes(url)) immagini.push(url)
    })
  }
  return immagini
})

const labelGeoConcessionario = (x: Concessionario) => {
  const p = (x.provincia || '').toString().trim()
  const city = (x.citta || '').toString().trim()
  return p || city
}

const locationMatchesFilter = (concessionario: Concessionario, filtro: string) => {
  const q = (filtro || '').toString().trim().toLowerCase()
  if (!q) return true
  const citta = (concessionario.citta || '').toString().trim().toLowerCase()
  const comune = (concessionario.comune || '').toString().trim().toLowerCase()
  const provincia = (concessionario.provincia || '').toString().trim().toLowerCase()
  return citta === q || comune === q || provincia === q
    || citta.includes(q) || comune.includes(q) || provincia.includes(q)
}

const tutteLeProvince = computed(() => {
  const c = moto.value?.concessionari
  if (!c) return []
  const counts: Record<string, number> = {}
  c.forEach((x) => {
    const label = labelGeoConcessionario(x)
    if (!label) return
    counts[label] = (counts[label] || 0) + 1
  })
  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => a.label.localeCompare(b.label))
})

const concessionariFiltrati = computed(() => {
  const c = moto.value?.concessionari
  if (!c) return []
  const filtro = geoSelezionata.value?.trim()
  if (!filtro) return c
  return c.filter((x) => locationMatchesFilter(x, filtro))
})

const concessionariPronta = computed(() => concessionariFiltrati.value.filter(x => (x.stato_consegna || 'ordinabili') === 'in_pronta_consegna'))
const concessionariInArrivo = computed(() => concessionariFiltrati.value.filter(x => (x.stato_consegna || '') === 'in_arrivo'))
const concessionariOrdinabili = computed(() => concessionariFiltrati.value.filter(x => ['ordinabili', null, undefined, ''].includes(x.stato_consegna || '')))

const modalImages = computed(() => tutteLeImmagini.value)

const onGeoChange = () => {
  const q = { ...route.query } as Record<string, unknown>
  if (geoSelezionata.value) q.provincia = geoSelezionata.value
  else delete q.provincia
  delete q.citta
  router.replace({ path: route.path, query: q as any })
}

watch(
  () => [route.query.provincia, route.query.citta],
  () => {
    const v = ((route.query.provincia || route.query.citta) as string) || ''
    geoSelezionata.value = v
  },
  { immediate: true }
)

watch(() => route.query.modal, (v) => { if (v === 'true') forceModalClosed.value = false }, { immediate: true })
watch(isModal, (open) => { modalReady.value = open }, { immediate: true })

const openImageModal = (img: string, idx?: number) => {
  const arr = tutteLeImmagini.value
  if (idx !== undefined) modalImageIndex.value = idx
  else modalImageIndex.value = Math.max(0, arr.indexOf(img))
  showImageModal.value = true
}
const closeImageModal = () => { showImageModal.value = false }
const handleGalleryIndexChange = (idx: number) => { currentImageIndex.value = idx }

onMounted(async () => {
  try {
    const categoria = route.params.categoria as string
    const slug = route.params.slug as string
    const motoId = (route.query.id as string) || ''
    const fromQuery = ((route.query.provincia || route.query.citta) as string) || ''
    let geoFromStorage = fromQuery.trim()
    try {
      const saved = sessionStorage.getItem('filters')
      if (saved) {
        const parsed = JSON.parse(saved)
        const g = (parsed?.provincia || parsed?.citta || '').toString().trim()
        if (g) geoFromStorage = geoFromStorage || g
      }
    } catch {}
    if (!geoFromStorage) {
      geoFromStorage =
        localStorage.getItem('selectedProvincia')
        || localStorage.getItem('selectedCitta')
        || localStorage.getItem('selectedCity')
        || ''
    }

    const response = await $fetch('/api/motos/by-slug', {
      method: 'POST',
      body: {
        categoria,
        slug,
        provincia: geoFromStorage || undefined,
        citta: geoFromStorage || undefined,
        id: motoId || null
      },
      headers: { 'cache-control': 'no-cache' }
    })

    if (response?.error) {
      error.value = response.message || 'Errore caricamento'
      moto.value = null
      return
    }

    moto.value = response
    if (fromQuery.trim()) geoSelezionata.value = fromQuery.trim()
    else if (geoFromStorage) geoSelezionata.value = geoFromStorage
  } catch (e: any) {
    error.value = e?.data?.message || e?.message || 'Errore di rete'
    moto.value = null
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
html { scroll-behavior: smooth; }
</style>
