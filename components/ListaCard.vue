<template>
  <div
    :data-moto-id="moto._id || moto.id"
    class="bg-white p-4 rounded-2xl card-hover border border-slate-200 shadow-sm flex flex-col gap-3 cursor-pointer group w-full min-w-0"
    @click="$emit('open', moto)"
  >
    <div class="flex flex-col lg:flex-row gap-3">
      <!-- Colonna immagine + gallery thumbnail (stile listing con più foto) -->
      <!-- min-w-0: altrimenti la colonna si allarga a tutte le thumb e non scorre mai -->
      <div class="flex min-w-0 w-full max-w-full flex-col gap-1.5 lg:w-[220px] lg:max-w-[220px] xl:w-[240px] xl:max-w-[240px] shrink-0">
        <div class="relative h-[128px] bg-[#f8fafc] rounded-xl flex items-center justify-center border border-slate-100 overflow-hidden">
          <div class="absolute top-2 left-2 z-10 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full shadow-sm border border-slate-200 flex items-center gap-1.5">
            <img v-if="moto.logo_marca || moto.logoMarca" :src="moto.logo_marca || moto.logoMarca" :alt="moto.marca" class="h-3">
            <span class="text-[10px] font-bold text-slate-800">{{ moto.marca }}</span>
          </div>
          <div class="absolute top-2 right-2 z-10">
            <span class="bg-white/90 backdrop-blur border border-slate-200 shadow-sm px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-700 flex items-center gap-1">🇮🇹 <span>Italia</span></span>
          </div>
          <img
            v-if="cardImage"
            :src="cardImage"
            :alt="`${moto.marca} ${moto.modello} in offerta`"
            class="w-full h-full object-contain p-2"
            loading="lazy"
          >
          <span v-else class="text-4xl text-slate-300">🏍️</span>

          <!-- Indicatori punti (più immagini) -->
          <div
            v-if="galleryImages.length > 1"
            class="absolute bottom-1.5 left-0 right-0 flex justify-center gap-1 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <span
              v-for="(_, i) in galleryImages"
              :key="i"
              class="h-1 rounded-full transition-all duration-200"
              :class="i === safeGalleryIndex ? 'w-3 bg-white shadow-sm' : 'w-1 bg-white/50'"
            />
          </div>
        </div>

        <!-- Galleria thumb: gradienti “c’è altro”, drag desktop, swipe/rotella -->
        <div
          v-if="galleryImages.length > 1"
          class="relative min-w-0 w-full"
        >
          <div
            v-show="thumbOverflow && thumbFadeLeft"
            class="pointer-events-none absolute left-0 top-0 z-[1] h-12 w-8 rounded-l-md bg-gradient-to-r from-white via-white/90 to-transparent"
            aria-hidden="true"
          />
          <div
            v-show="thumbOverflow && thumbFadeRight"
            class="pointer-events-none absolute right-0 top-0 z-[1] h-12 w-8 rounded-r-md bg-gradient-to-l from-white via-white/90 to-transparent"
            aria-hidden="true"
          />
          <div
            ref="thumbStripEl"
            class="thumb-gallery flex min-w-0 w-full max-w-full cursor-grab snap-x snap-proximity gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-0.5 pb-0.5 touch-pan-x scroll-smooth active:cursor-grabbing"
            :class="{ 'thumb-gallery--dragging': thumbDragActive }"
            role="tablist"
            aria-label="Galleria immagini"
            @scroll.passive="updateThumbOverflowState"
            @pointerdown="onThumbPointerDown"
            @pointermove="onThumbPointerMove"
            @pointerup="onThumbPointerUp"
            @pointercancel="onThumbPointerUp"
            @click.capture="onThumbStripClickCapture"
          >
            <button
              v-for="(url, i) in galleryImages"
              :key="`${url}-${i}`"
              type="button"
              :data-thumb-idx="i"
              class="relative size-12 shrink-0 snap-start select-none rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-prontoVerde focus-visible:ring-offset-1"
              :class="i === safeGalleryIndex ? 'border-prontoVerde ring-1 ring-prontoVerde/40 shadow-sm' : 'border-slate-200 opacity-85 hover:opacity-100 hover:border-slate-300'"
              :aria-label="`Immagine ${i + 1} di ${galleryImages.length}`"
              :aria-selected="i === safeGalleryIndex"
              @click.stop="onSelectThumb(i)"
            >
              <img
                :src="url"
                :alt="`Anteprima ${i + 1}`"
                class="pointer-events-none h-full w-full object-cover bg-slate-100"
                draggable="false"
                loading="lazy"
              >
            </button>
          </div>
          <div
            v-if="galleryImages.length > 1"
            class="mt-1 flex items-center justify-center gap-2 text-[10px] font-medium text-slate-500"
          >
            <span class="tabular-nums text-slate-600">
              {{ safeGalleryIndex + 1 }} / {{ galleryImages.length }}
            </span>
            <span
              v-if="thumbOverflow"
              class="max-w-[140px] truncate text-slate-400"
            >
              scorri · trascina · rotella
            </span>
          </div>
        </div>
      </div>

      <div class="flex-1 flex flex-col justify-center">
        <h2 class="font-app text-[20px] md:text-[24px] font-extrabold text-slate-900 leading-tight tracking-tight">{{ moto.marca }} {{ moto.modello }}</h2>
        <p class="text-[11px] font-medium text-slate-400 mt-0.5">{{ moto.allestimento || '—' }}</p>
        <div class="mt-3 flex items-center gap-2">
          <span class="relative flex h-2 w-2 shrink-0"><span class="animate-ping absolute h-full w-full rounded-full bg-prontoVerde opacity-75"></span><span class="relative inline-flex rounded-full h-2 w-2 bg-prontoVerde"></span></span>
          <p class="text-[13px] font-bold text-slate-900">{{ offerteInCitta }} offerte attive su {{ cittaLabel }}</p>
        </div>
        <p class="text-[12px] text-slate-500 mt-0.5"><span class="font-semibold text-slate-700">{{ ufficiali }}</span> ufficiali · <span class="font-semibold text-slate-700">{{ multimarca }}</span> multimarca</p>
      </div>

      <div class="w-full lg:w-[170px] xl:w-[190px] flex flex-col justify-between items-start lg:items-end text-left lg:text-right shrink-0 py-1">
        <div>
          <p class="text-[11px] font-medium text-slate-400 uppercase tracking-widest mb-0.5">Da listino</p>
          <p class="font-app text-[24px] font-extrabold text-slate-900 leading-none tracking-tight">{{ prezzoLabel }}</p>
          <p v-if="rataMensile" class="text-[12px] text-slate-500 mt-0.5">da <span class="font-bold text-slate-800">€ {{ rataMensile }}</span> / mese</p>
        </div>
        <button
          type="button"
          class="btn-cta w-full bg-slate-900 text-white py-2.5 rounded-xl font-bold text-[13px] hover:bg-prontoVerde text-center mt-3 shadow-sm hover:shadow-md active:scale-[0.98] transition-all"
          @click.stop="$emit('open', moto)"
        >
          Confronta {{ offerteInCitta }} offerte
        </button>
      </div>
    </div>

    <div class="flex flex-wrap gap-1.5">
      <div v-if="moto.cilindrata" class="bg-[#f1f5f9] text-slate-600 px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-100">Cilindrata <span class="font-bold text-slate-900 ml-0.5">{{ moto.cilindrata }} cc</span></div>
      <div v-if="moto.potenza" class="bg-[#f1f5f9] text-slate-600 px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-100">Potenza <span class="font-bold text-slate-900 ml-0.5">{{ moto.potenza }} cv</span></div>
      <div v-if="moto.peso_a_secco || moto.pesoASecco" class="bg-[#f1f5f9] text-slate-600 px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-100">Peso <span class="font-bold text-slate-900 ml-0.5">{{ moto.peso_a_secco || moto.pesoASecco }} kg</span></div>
      <div v-if="moto.altezza_sella_da_terra_min || moto.altezzaSella" class="bg-[#f1f5f9] text-slate-600 px-2.5 py-1 rounded-full text-[11px] font-medium border border-slate-100">Sella <span class="font-bold text-slate-900 ml-0.5">{{ moto.altezza_sella_da_terra_min || moto.altezzaSella }} mm</span></div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <div class="card-block border border-slate-200 rounded-xl p-2.5 bg-white">
        <div class="flex justify-between items-center mb-2">
          <div class="flex items-center gap-1.5 text-slate-900 font-extrabold text-[12px]">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
            Stock
          </div>
          <div class="tooltip relative cursor-help">
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="tooltiptext">Disponibilità nei concessionari.</span>
          </div>
        </div>
        <div class="space-y-1">
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Pronta consegna</span> <span class="font-extrabold text-slate-900">{{ stock.pronta }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Già ordinate</span> <span class="font-extrabold text-slate-900">{{ stock.inArrivo }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Su ordinazione</span> <span class="font-extrabold text-slate-900">{{ stock.ordinabili }}</span></div>
        </div>
      </div>

      <div class="card-block border border-slate-200 rounded-xl p-2.5 bg-white">
        <div class="flex justify-between items-center mb-2">
          <div class="flex items-center gap-1.5 text-slate-900 font-extrabold text-[12px]">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"></path></svg>
            Promozioni
          </div>
          <div class="tooltip relative cursor-help">
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="tooltiptext">Sconti, Km 0 e vantaggi economici.</span>
          </div>
        </div>
        <div class="space-y-1">
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Km 0</span> <span class="font-extrabold text-slate-900">{{ promozioni.km0 }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Extra Sconto</span> <span class="font-extrabold text-slate-900">{{ promozioni.extraSconto }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Immatricolazione</span> <span class="font-extrabold text-slate-900">{{ promozioni.immatricolazione }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Accessori</span> <span class="font-extrabold text-slate-900">{{ promozioni.accessori }}</span></div>
        </div>
      </div>

      <div class="card-block border border-slate-200 rounded-xl p-2.5 bg-white">
        <div class="flex justify-between items-center mb-2">
          <div class="flex items-center gap-1.5 text-slate-900 font-extrabold text-[12px]">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg>
            Servizi
          </div>
          <div class="tooltip relative cursor-help">
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="tooltiptext">Ritiro usato e finanziamenti.</span>
          </div>
        </div>
        <div class="space-y-1">
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Permuta</span> <span class="font-extrabold text-slate-900">{{ servizi.permuta }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Contovendita</span> <span class="font-extrabold text-slate-900">{{ servizi.contovendita }}</span></div>
          <div class="flex justify-between text-[11.5px]"><span class="text-slate-700">Finanziamento</span> <span class="font-extrabold text-slate-900">{{ servizi.finanziamento }}</span></div>
        </div>
      </div>

      <div class="card-block border border-slate-200 rounded-xl p-2.5 bg-white">
        <div class="flex justify-between items-center mb-2">
          <div class="flex items-center gap-1.5 text-slate-900 font-extrabold text-[12px]">
            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197m0 0a3 3 0 013-3h3.75a3 3 0 013 3v2.197a3 3 0 01-3 3h-3.75a3 3 0 01-3-3z"/></svg>
            Colori
          </div>
          <div class="tooltip relative cursor-help">
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="tooltiptext">Gamma colori catalogo (da admin) o tinte segnalate dai concessionari.</span>
          </div>
        </div>
        <div v-if="coloriRowsFull.length" class="space-y-1.5">
          <div
            v-for="(row, i) in coloriRowsVisible"
            :key="i"
            class="flex items-center gap-2 text-[11.5px] min-w-0"
          >
            <span
              v-if="row.hex"
              class="w-3.5 h-3.5 rounded-full border border-slate-200 shrink-0 shadow-sm"
              :style="{ backgroundColor: row.hex }"
              aria-hidden="true"
            />
            <span v-else class="w-3.5 h-3.5 rounded-full border border-dashed border-slate-300 shrink-0 bg-slate-50" aria-hidden="true" />
            <span class="text-slate-700 leading-snug truncate" :title="row.nome">{{ row.nome }}</span>
          </div>
          <button
            v-if="!coloriEspansi && coloriAltriCount > 0"
            type="button"
            class="text-[10px] font-bold text-prontoVerde hover:underline text-left pt-0.5 w-full"
            @click.stop="coloriEspansi = true"
          >
            Vedi altri {{ coloriAltriCount }} {{ coloriAltriCount === 1 ? 'colore' : 'colori' }}
          </button>
          <button
            v-else-if="coloriEspansi && coloriRowsFull.length > coloriCompatte"
            type="button"
            class="text-[10px] font-bold text-slate-500 hover:underline text-left pt-0.5 w-full"
            @click.stop="coloriEspansi = false"
          >
            Mostra meno
          </button>
        </div>
        <div v-else class="space-y-1">
          <div class="text-[11.5px] text-slate-500">—</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    moto: Record<string, any>
    cardImage: string
    /** URL immagini per thumbnail + indicatori (copertina + gallery) */
    galleryImages?: string[]
    /** Indice immagine attiva (sincronizzato con la card in lista) */
    galleryIndex?: number
    cittaLabel: string
    offerteInCitta: number
    ufficiali: number
    multimarca: number
    prezzoLabel: string
    rataMensile: string | null
    stock: { pronta: number; inArrivo: number; ordinabili: number }
    promozioni: { km0: number; extraSconto: number; immatricolazione: number; accessori: number }
    servizi: { permuta: number; contovendita: number; finanziamento: number }
    /** Nomi (+ hex opz.) da catalogo admin o { nome } dai concessionari */
    colori: Array<string | { nome?: string; name?: string; hex?: string }>
  }>(),
  {
    galleryImages: () => [],
    galleryIndex: 0
  }
)

const emit = defineEmits<{
  open: [moto: Record<string, any>]
  'update-gallery-index': [index: number]
}>()

/** Righe colori visibili senza espandere la card */
const coloriCompatte = 3
const coloriEspansi = ref(false)

function parseColoriRows (raw: Array<string | { nome?: string; name?: string; hex?: string }> | undefined) {
  const rows: Array<{ nome: string; hex?: string }> = []
  for (const c of raw || []) {
    if (typeof c === 'string') {
      const t = c.trim()
      if (t) rows.push({ nome: t })
      continue
    }
    if (c && typeof c === 'object') {
      const nome = (c.nome || c.name || '').toString().trim()
      if (!nome) continue
      const hexRaw = (c.hex || '').toString().trim()
      const hex =
        hexRaw && /^#?[0-9a-fA-F]{3,8}$/.test(hexRaw)
          ? hexRaw.startsWith('#')
            ? hexRaw
            : `#${hexRaw}`
          : undefined
      rows.push(hex ? { nome, hex } : { nome })
    }
  }
  return rows
}

const coloriRowsFull = computed(() => parseColoriRows(props.colori))

const coloriRowsVisible = computed(() => {
  const all = coloriRowsFull.value
  if (coloriEspansi.value || all.length <= coloriCompatte) return all
  return all.slice(0, coloriCompatte)
})

const coloriAltriCount = computed(() =>
  Math.max(0, coloriRowsFull.value.length - coloriCompatte)
)

watch(
  () => props.moto?._id || props.moto?.id,
  () => {
    coloriEspansi.value = false
  }
)

const safeGalleryIndex = computed(() => {
  const n = props.galleryImages?.length ?? 0
  if (n <= 0) return 0
  const idx = Number(props.galleryIndex) || 0
  return Math.max(0, Math.min(idx, n - 1))
})

const thumbStripEl = ref<HTMLElement | null>(null)
const thumbOverflow = ref(false)
const thumbFadeLeft = ref(false)
const thumbFadeRight = ref(false)
const thumbDragActive = ref(false)
const suppressThumbClick = ref(false)

let thumbDragPointerId = -1
let thumbDragStartX = 0
let thumbDragStartScroll = 0
let thumbDragMoved = false
let thumbDragListening = false

function updateThumbOverflowState() {
  const el = thumbStripEl.value
  if (!el) return
  const { scrollLeft, scrollWidth, clientWidth } = el
  const overflow = scrollWidth > clientWidth + 1
  thumbOverflow.value = overflow
  thumbFadeLeft.value = overflow && scrollLeft > 2
  thumbFadeRight.value = overflow && scrollLeft < scrollWidth - clientWidth - 2
}

/** Con overflow: centra sempre la miniatura attiva (nessuna foto “incastrata” ai bordi) */
function scrollActiveThumbIntoView(index: number) {
  const strip = thumbStripEl.value
  if (!strip || (props.galleryImages?.length ?? 0) <= 1) return
  if (strip.scrollWidth <= strip.clientWidth + 1) return
  const safe = Math.max(0, Math.min(index, props.galleryImages.length - 1))
  const btn = strip.querySelector<HTMLElement>(`button[data-thumb-idx="${safe}"]`)
  if (!btn) return
  btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
}

function onSelectThumb(i: number) {
  if (suppressThumbClick.value) return
  emit('update-gallery-index', i)
}

function onThumbPointerDown(e: PointerEvent) {
  const el = thumbStripEl.value
  if (!el || e.button !== 0) return
  if (el.scrollWidth <= el.clientWidth + 1) return
  thumbDragPointerId = e.pointerId
  thumbDragStartX = e.clientX
  thumbDragStartScroll = el.scrollLeft
  thumbDragMoved = false
  thumbDragListening = true
  try {
    el.setPointerCapture(e.pointerId)
  } catch {
    /* ignore */
  }
}

function onThumbPointerMove(e: PointerEvent) {
  if (!thumbDragListening || e.pointerId !== thumbDragPointerId) return
  const el = thumbStripEl.value
  if (!el) return
  const delta = thumbDragStartX - e.clientX
  if (Math.abs(delta) > 5) {
    thumbDragMoved = true
    thumbDragActive.value = true
    el.scrollLeft = thumbDragStartScroll + delta
    updateThumbOverflowState()
  }
}

function onThumbPointerUp(e: PointerEvent) {
  if (!thumbDragListening || e.pointerId !== thumbDragPointerId) return
  const el = thumbStripEl.value
  thumbDragListening = false
  thumbDragPointerId = -1
  thumbDragActive.value = false
  if (el) {
    try {
      el.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }
  if (thumbDragMoved) {
    suppressThumbClick.value = true
    setTimeout(() => {
      suppressThumbClick.value = false
    }, 0)
  }
  thumbDragMoved = false
}

function onThumbStripClickCapture(e: MouseEvent) {
  if (!suppressThumbClick.value) return
  e.preventDefault()
  e.stopPropagation()
}

/** Rotella verticale → scroll orizzontale (solo se c’è overflow) */
function onThumbWheel(e: WheelEvent) {
  const el = thumbStripEl.value
  if (!el || el.scrollWidth <= el.clientWidth + 1) return
  if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
  if (e.deltaY === 0) return
  e.preventDefault()
  el.scrollLeft += e.deltaY
  updateThumbOverflowState()
}

let thumbResizeObserver: ResizeObserver | null = null

watch(thumbStripEl, (el, prev) => {
  prev?.removeEventListener('wheel', onThumbWheel)
  thumbResizeObserver?.disconnect()
  thumbResizeObserver = null
  if (el) {
    el.addEventListener('wheel', onThumbWheel, { passive: false })
    if (typeof ResizeObserver !== 'undefined') {
      thumbResizeObserver = new ResizeObserver(() => updateThumbOverflowState())
      thumbResizeObserver.observe(el)
    }
    nextTick(() => updateThumbOverflowState())
  }
})

onUnmounted(() => {
  thumbStripEl.value?.removeEventListener('wheel', onThumbWheel)
  thumbResizeObserver?.disconnect()
  thumbResizeObserver = null
})

watch(safeGalleryIndex, (idx) => {
  nextTick(() => scrollActiveThumbIntoView(idx))
})

watch(
  () => props.galleryImages?.length ?? 0,
  () => {
    nextTick(() => {
      updateThumbOverflowState()
      scrollActiveThumbIntoView(safeGalleryIndex.value)
    })
  }
)
</script>

<style scoped>
/* Scrollbar nascosta, swipe touch mantiene overflow-x-auto */
.thumb-gallery {
  -ms-overflow-style: none;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.thumb-gallery::-webkit-scrollbar {
  display: none;
}
.thumb-gallery--dragging {
  user-select: none;
}
</style>
