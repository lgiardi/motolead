<template>
  <div class="w-full">
    <!-- Immagine principale -->
    <div
      class="relative w-full min-h-[280px] max-h-[min(52vh,520px)] bg-[#f1f5f9] rounded-2xl flex items-center justify-center border border-slate-100 overflow-hidden"
    >
      <div
        v-if="brandLogoUrl && brandName"
        class="absolute top-3 left-3 bg-white/90 backdrop-blur px-3 py-1.5 rounded-full shadow-sm border border-slate-200 flex items-center gap-1.5 z-10"
      >
        <img :src="brandLogoUrl" :alt="brandName" class="h-3.5" loading="lazy">
        <span class="text-[11px] font-bold text-slate-800">{{ brandName }}</span>
      </div>

      <button
        v-if="images.length"
        type="button"
        class="relative w-full min-h-[280px] h-[min(52vh,520px)] max-h-[min(52vh,520px)] flex items-center justify-center p-4 sm:p-6 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8abf44] rounded-2xl"
        :aria-label="`Apri galleria immagini: ${altBase}`"
        @click="openLightbox(activeIdx)"
      >
        <img
          :src="images[activeIdx]"
          :alt="`${altBase} — immagine ${activeIdx + 1} di ${images.length}`"
          class="max-w-full max-h-full w-auto h-auto object-contain"
          loading="eager"
        >
      </button>
      <div v-else class="text-6xl py-8" aria-hidden="true">🏍️</div>
    </div>

    <!-- Thumbnail -->
    <div
      v-if="images.length > 1"
      class="mt-2 flex gap-2 overflow-x-auto pb-1 -mx-0.5 px-0.5"
      role="tablist"
      aria-label="Miniature galleria"
    >
      <button
        v-for="(url, i) in images"
        :key="i + '-' + url"
        type="button"
        role="tab"
        :aria-selected="i === activeIdx"
        class="shrink-0 rounded-xl border-2 overflow-hidden transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8abf44]"
        :class="i === activeIdx ? 'border-[#8abf44] ring-2 ring-[#8abf44]/30' : 'border-slate-200 opacity-80 hover:opacity-100'"
        @click="activeIdx = i"
      >
        <img
          :src="url"
          :alt="`Miniatura ${i + 1}`"
          class="w-16 h-16 object-cover"
          loading="lazy"
        >
      </button>
    </div>

    <!-- Testo SEO -->
    <p
      v-if="seoTrim"
      class="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line"
    >
      {{ seoTrim }}
    </p>

    <!-- Colori catalogo (stesso formato lista: stringhe o { nome, hex }) -->
    <div
      v-if="coloriRowsFull.length"
      :class="seoTrim ? 'mt-4' : 'mt-3'"
    >
      <p class="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5 shrink-0 text-slate-500" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197m0 0a3 3 0 013-3h3.75a3 3 0 013 3v2.197a3 3 0 01-3 3h-3.75a3 3 0 01-3-3z"/></svg>
        Colori
      </p>
      <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 list-none p-0 m-0" role="list">
        <li
          v-for="(row, i) in coloriRowsFull"
          :key="i + '-' + row.nome"
          class="flex items-center gap-2 text-[13px] text-slate-700 min-w-0"
        >
          <span
            v-if="row.hex"
            class="w-4 h-4 rounded-full border border-slate-200 shrink-0 shadow-sm"
            :style="{ backgroundColor: row.hex }"
            aria-hidden="true"
          />
          <span v-else class="w-4 h-4 rounded-full border border-dashed border-slate-300 shrink-0 bg-slate-50" aria-hidden="true" />
          <span class="leading-snug truncate min-w-0" :title="row.nome">{{ row.nome }}</span>
        </li>
      </ul>
    </div>

    <Teleport to="body">
      <div
        v-if="lightboxOpen && images.length"
        class="fixed inset-0 z-[400] flex flex-col items-center justify-center bg-black/92 p-4 md:p-8"
        role="dialog"
        aria-modal="true"
        :aria-label="`Galleria: ${altBase}`"
        @click="closeLightbox"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <button
          type="button"
          class="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center text-xl font-light"
          aria-label="Chiudi"
          @click.stop="closeLightbox"
        >
          ×
        </button>

        <button
          v-if="images.length > 1"
          type="button"
          class="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center"
          aria-label="Immagine precedente"
          @click.stop="prevLb"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <button
          v-if="images.length > 1"
          type="button"
          class="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center"
          aria-label="Immagine successiva"
          @click.stop="nextLb"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
        </button>

        <div class="flex-1 flex items-center justify-center w-full min-h-0 pointer-events-none">
          <img
            :src="images[lightboxIdx]"
            :alt="`${altBase} — ${lightboxIdx + 1} / ${images.length}`"
            class="max-w-full max-h-[85vh] w-auto h-auto object-contain select-none pointer-events-auto"
            draggable="false"
            @click.stop
          >
        </div>
        <p v-if="images.length > 1" class="mt-3 text-xs text-white/70 tabular-nums pointer-events-none">
          {{ lightboxIdx + 1 }} / {{ images.length }}
        </p>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
const props = defineProps({
  coverUrl: { type: String, default: '' },
  galleryUrls: { type: Array, default: () => [] },
  altBase: { type: String, default: 'Moto' },
  seoText: { type: String, default: '' },
  brandLogoUrl: { type: String, default: '' },
  brandName: { type: String, default: '' },
  /** Catalogo admin / DB: stringhe o oggetti { nome, hex } */
  colori: { type: Array, default: () => [] }
})

const images = computed(() => {
  const out = []
  const seen = new Set()
  const add = (u) => {
    const s = (u || '').toString().trim()
    if (!s || seen.has(s)) return
    seen.add(s)
    out.push(s)
  }
  add(props.coverUrl)
  for (const g of props.galleryUrls || []) {
    add(typeof g === 'string' ? g : '')
  }
  return out
})

const activeIdx = ref(0)
watch(images, (arr) => {
  if (activeIdx.value >= arr.length) {
    activeIdx.value = Math.max(0, arr.length - 1)
  }
}, { deep: true })

const seoTrim = computed(() => (props.seoText || '').toString().trim())

function parseColoriRows (raw) {
  const rows = []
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

const lightboxOpen = ref(false)
const lightboxIdx = ref(0)

watch(activeIdx, (i) => {
  if (lightboxOpen.value && images.value.length) {
    lightboxIdx.value = Math.max(0, Math.min(i, images.value.length - 1))
  }
})

function openLightbox (i) {
  if (!images.value.length) return
  lightboxIdx.value = Math.max(0, Math.min(i, images.value.length - 1))
  lightboxOpen.value = true
}

function closeLightbox () {
  lightboxOpen.value = false
}

function prevLb () {
  const n = images.value.length
  if (!n) return
  lightboxIdx.value = (lightboxIdx.value - 1 + n) % n
}

function nextLb () {
  const n = images.value.length
  if (!n) return
  lightboxIdx.value = (lightboxIdx.value + 1) % n
}

let touchStartX = 0
function onTouchStart (e) {
  touchStartX = e.changedTouches[0]?.clientX ?? 0
}
function onTouchEnd (e) {
  if (images.value.length < 2) return
  const x = e.changedTouches[0]?.clientX ?? 0
  const d = x - touchStartX
  if (Math.abs(d) < 50) return
  if (d > 0) prevLb()
  else nextLb()
}

function onKeydown (e) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeLightbox()
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevLb()
  }
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextLb()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeydown)
  }
})
onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>
