<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[500] flex items-center justify-center p-4" @click.self="$emit('close')">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('close')"></div>

      <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col" style="max-height: 90vh">

        <!-- Header: progress bar + close -->
        <div class="px-6 pt-5 pb-4 border-b border-slate-100">
          <div class="flex items-center justify-between mb-3">
            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Step {{ currentStep }} di 4</span>
            <button class="flex items-center justify-center w-7 h-7 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition" aria-label="Chiudi" @click="$emit('close')">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="flex items-center gap-2">
            <div v-for="s in 4" :key="s" class="h-1.5 flex-1 rounded-full transition-all duration-300" :class="s <= currentStep ? 'bg-[#8abf44]' : 'bg-slate-200'"></div>
          </div>
        </div>

        <!-- Body scrollabile -->
        <div class="flex-1 overflow-y-auto px-6 py-5">

          <!-- STEP 1: Tipo moto -->
          <div v-if="currentStep === 1">
            <h2 class="text-[18px] font-bold text-slate-900 mb-1">Che tipo di moto cerchi?</h2>
            <p class="text-[13px] text-slate-500 mb-5">Seleziona la categoria che ti interessa</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.categoria === '' ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.categoria = ''">
                <span class="text-[13px] font-semibold text-slate-800 leading-tight">Tutti i tipi</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.categoria === '' ? 'text-[#8abf44]' : 'text-slate-400'">{{ totalCount }} modelli</span>
              </button>
              <button v-for="cat in props.stats.categorie" :key="cat.name" type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.categoria === cat.name ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.categoria = cat.name">
                <span class="text-[13px] font-semibold text-slate-800 leading-tight">{{ cat.name }}</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.categoria === cat.name ? 'text-[#8abf44]' : 'text-slate-400'">{{ cat.count ?? '' }} modelli</span>
              </button>
            </div>
          </div>

          <!-- STEP 2: Cilindrata -->
          <div v-else-if="currentStep === 2">
            <h2 class="text-[18px] font-bold text-slate-900 mb-1">Quale cilindrata preferisci?</h2>
            <p class="text-[13px] text-slate-500 mb-4">
              Tipo: <span class="font-semibold text-slate-700">{{ selected.categoria || 'Tutti i tipi' }}</span>
            </p>
            <div v-if="loadingStats" class="flex items-center justify-center py-8 gap-2 text-slate-400 text-[13px]">
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
              Caricamento...
            </div>
            <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.cilindrata === '' ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.cilindrata = ''">
                <span class="text-[13px] font-semibold text-slate-800">Qualsiasi</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.cilindrata === '' ? 'text-[#8abf44]' : 'text-slate-400'">tutte le cilindrate</span>
              </button>
              <button v-for="cil in currentStats.cilindrate" :key="cil.value" type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.cilindrata === String(cil.value) ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.cilindrata = String(cil.value)">
                <span class="text-[13px] font-semibold text-slate-800">{{ formatCilindrata(cil.value) }}</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.cilindrata === String(cil.value) ? 'text-[#8abf44]' : 'text-slate-400'">{{ cil.count ?? '' }} modelli</span>
              </button>
            </div>
          </div>

          <!-- STEP 3: Marca -->
          <div v-else-if="currentStep === 3">
            <h2 class="text-[18px] font-bold text-slate-900 mb-1">Quale marca preferisci?</h2>
            <p class="text-[13px] text-slate-500 mb-4">
              Tipo: <span class="font-semibold text-slate-700">{{ selected.categoria || 'Tutti i tipi' }}</span>
              <span class="mx-1 text-slate-300">·</span>
              Cilindrata: <span class="font-semibold text-slate-700">{{ selected.cilindrata ? formatCilindrata(selected.cilindrata) : 'Qualsiasi' }}</span>
            </p>
            <div v-if="loadingStats" class="flex items-center justify-center py-8 gap-2 text-slate-400 text-[13px]">
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
              Caricamento...
            </div>
            <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.marca === '' ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.marca = ''">
                <span class="text-[13px] font-semibold text-slate-800">Tutte le marche</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.marca === '' ? 'text-[#8abf44]' : 'text-slate-400'">qualsiasi marca</span>
              </button>
              <button v-for="m in currentStats.marche" :key="m.name" type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.marca === m.name ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.marca = m.name">
                <span class="text-[13px] font-semibold text-slate-800">{{ m.name }}</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.marca === m.name ? 'text-[#8abf44]' : 'text-slate-400'">{{ m.count ?? '' }} modelli</span>
              </button>
            </div>
          </div>

          <!-- STEP 4: Provincia -->
          <div v-else-if="currentStep === 4">
            <h2 class="text-[18px] font-bold text-slate-900 mb-1">In quale provincia vuoi acquistarla?</h2>
            <p class="text-[13px] text-slate-500 mb-4">
              Tipo: <span class="font-semibold text-slate-700">{{ selected.categoria || 'Tutti i tipi' }}</span>
              <span class="mx-1 text-slate-300">·</span>
              Cilindrata: <span class="font-semibold text-slate-700">{{ selected.cilindrata ? formatCilindrata(selected.cilindrata) : 'Qualsiasi' }}</span>
              <span class="mx-1 text-slate-300">·</span>
              Marca: <span class="font-semibold text-slate-700">{{ selected.marca || 'Tutte' }}</span>
            </p>
            <div v-if="loadingStats" class="flex items-center justify-center py-8 gap-2 text-slate-400 text-[13px]">
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
              Caricamento...
            </div>
            <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.provincia === '' ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.provincia = ''">
                <span class="text-[13px] font-semibold text-slate-800">Tutta Italia</span>
                <span class="text-[11px] font-bold mt-1" :class="selected.provincia === '' ? 'text-[#8abf44]' : 'text-slate-400'">tutte le offerte</span>
              </button>
              <button v-for="cit in (currentStats.provincie || [])" :key="cit.name" type="button" class="flex flex-col items-start px-4 py-3 rounded-xl border-2 transition-all text-left" :class="selected.provincia === cit.name ? 'border-[#8abf44] bg-[rgba(138,191,68,0.07)]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'" @click="selected.provincia = cit.name">
                <span class="text-[13px] font-semibold text-slate-800">{{ cit.name }}</span>
                <span v-if="cit.count != null && cit.count > 0" class="text-[11px] font-bold mt-1" :class="selected.provincia === cit.name ? 'text-[#8abf44]' : 'text-slate-400'">{{ cit.count }} offerte</span>
              </button>
            </div>
          </div>

        </div>

        <!-- Footer: navigazione -->
        <div class="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <button v-if="currentStep > 1" type="button" class="flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-slate-800 transition" @click="currentStep--">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
            Indietro
          </button>
          <div v-else></div>

          <button v-if="currentStep < 4" type="button" class="flex items-center gap-2 px-6 py-2.5 bg-[#8abf44] text-white font-bold text-[14px] rounded-xl hover:bg-[#7ab038] transition active:scale-[0.98]" @click="nextStep">
            Avanti
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
          </button>
          <button v-else type="button" class="flex items-center gap-2 px-6 py-2.5 bg-[#8abf44] text-white font-bold text-[14px] rounded-xl hover:bg-[#7ab038] transition active:scale-[0.98]" @click="applyAndClose">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            Cerca offerte
          </button>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  stats: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'apply'])

const currentStep = ref(1)

const selected = ref({
  categoria: '',
  cilindrata: '',
  marca: '',
  provincia: ''
})

const filteredStats = ref(null)
const loadingStats = ref(false)

// Stats correnti: filtrate se disponibili, altrimenti globali
const currentStats = computed(() => filteredStats.value || props.stats)

const totalCount = computed(() => {
  return props.stats.categorie?.reduce((acc, c) => acc + (c.count || 0), 0) || 0
})

const formatCilindrata = (val) => {
  if (!val) return ''
  const n = parseInt(val)
  const labels = {
    50:   'Fino a 80 cc',
    125:  '81 – 170 cc  (125)',
    300:  '171 – 300 cc',
    500:  '301 – 500 cc',
    650:  '501 – 650 cc',
    800:  '651 – 800 cc',
    1000: '801 – 1.000 cc',
    1300: '1.001 – 1.300 cc',
    1400: 'Oltre 1.300 cc'
  }
  return labels[n] || (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} cc` : `${n} cc`)
}

const loadFilteredStats = async () => {
  loadingStats.value = true
  try {
    const params = new URLSearchParams()
    if (selected.value.categoria) params.set('categoria', selected.value.categoria)
    if (selected.value.cilindrata) params.set('cilindrata', selected.value.cilindrata)
    if (selected.value.marca) params.set('marca', selected.value.marca)
    const data = await $fetch(`/api/motos/stats?${params.toString()}`)
    filteredStats.value = data
  } catch (e) {
    filteredStats.value = null
  } finally {
    loadingStats.value = false
  }
}

const nextStep = async () => {
  if (currentStep.value < 4) {
    currentStep.value++
    await loadFilteredStats()
  }
}

const applyAndClose = () => {
  emit('apply', {
    categoria: selected.value.categoria,
    cilindrata: selected.value.cilindrata,
    marca: selected.value.marca,
    citta: selected.value.provincia
  })
  emit('close')
}

onMounted(() => { document.body.style.overflow = 'hidden' })
onUnmounted(() => { document.body.style.overflow = '' })
</script>
