<template>
  <div class="flex-1 min-w-0 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar">
    <span class="shrink-0 text-[11px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap pr-1 border-r border-slate-200">Filtra le offerte</span>

    <!-- Tipologia -->
    <div class="relative shrink-0 group">
      <div class="flex items-center gap-1.5 h-9 px-3.5 bg-white border rounded-full text-[12px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap select-none transition-all"
        :class="filters.tipologia ? 'border-[#8abf44] text-[#8abf44] bg-green-50' : 'border-slate-300 hover:border-slate-500 hover:bg-slate-50'">
        Tipologia
        <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </div>
      <select class="absolute inset-0 opacity-0 w-full h-full cursor-pointer" :value="filters.tipologia" @change="emit('update:filters', { ...filters, tipologia: ($event.target as HTMLSelectElement).value })" aria-label="Tipologia dealer">
        <option value="">Tutti</option>
        <option value="ufficiale">{{ optUfficiale }}</option>
        <option value="selezionato">{{ optSelezionato }}</option>
        <option value="multimarca">{{ optMultimarca }}</option>
      </select>
    </div>

    <!-- Stock -->
    <div class="relative shrink-0 group">
      <div class="flex items-center gap-1.5 h-9 px-3.5 bg-white border rounded-full text-[12px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap select-none transition-all"
        :class="filters.stock ? 'border-[#8abf44] text-[#8abf44] bg-green-50' : 'border-slate-300 hover:border-slate-500 hover:bg-slate-50'">
        <span class="w-2 h-2 rounded-full bg-green-500 shrink-0"></span>
        Stock
        <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </div>
      <select class="absolute inset-0 opacity-0 w-full h-full cursor-pointer" :value="filters.stock" @change="emit('update:filters', { ...filters, stock: ($event.target as HTMLSelectElement).value })" aria-label="Stock">
        <option value="">Tutti</option>
        <option value="in_pronta_consegna">Pronta consegna</option>
        <option value="km0">Km 0</option>
        <option value="in_arrivo">In arrivo</option>
        <option value="ordinabili">Su ordinazione</option>
      </select>
    </div>

    <!-- Servizi -->
    <div class="relative shrink-0 group hidden sm:block">
      <div class="flex items-center gap-1.5 h-9 px-3.5 bg-white border rounded-full text-[12px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap select-none transition-all"
        :class="filters.servizi ? 'border-[#8abf44] text-[#8abf44] bg-green-50' : 'border-slate-300 hover:border-slate-500 hover:bg-slate-50'">
        Servizi
        <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </div>
      <select class="absolute inset-0 opacity-0 w-full h-full cursor-pointer" :value="filters.servizi" @change="emit('update:filters', { ...filters, servizi: ($event.target as HTMLSelectElement).value })" aria-label="Servizi">
        <option value="">Tutti</option>
        <option value="test_ride">Test Ride</option>
        <option value="permuta">Permuta</option>
      </select>
    </div>

    <!-- Reset filtri -->
    <button v-if="hasActiveFilters" @click="emit('reset')" class="shrink-0 flex items-center gap-1 h-9 px-3 bg-slate-100 border border-slate-200 rounded-full text-[11px] font-bold text-slate-600 hover:bg-slate-200 transition whitespace-nowrap">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
      Reset
    </button>
  </div>
</template>

<script setup lang="ts">
import { dealerTipoBadgeLabel } from '~/utils/dealerTipoLabel'

const props = withDefaults(
  defineProps<{
    filters: { tipologia: string; stock: string; servizi: string }
    counts: { ufficiali: number; selezionati: number; multimarca: number }
    marcaMoto?: string | null
  }>(),
  { marcaMoto: '' }
)

const optUfficiale = computed(
  () => `${dealerTipoBadgeLabel('ufficiale', props.marcaMoto)} (${props.counts.ufficiali})`
)
const optSelezionato = computed(
  () => `${dealerTipoBadgeLabel('selezionato', props.marcaMoto)} (${props.counts.selezionati})`
)
const optMultimarca = computed(
  () => `${dealerTipoBadgeLabel('multimarca', props.marcaMoto)} (${props.counts.multimarca})`
)

const emit = defineEmits<{
  (e: 'update:filters', v: { tipologia: string; stock: string; servizi: string }): void
  (e: 'reset'): void
}>()

const hasActiveFilters = computed(() => props.filters.tipologia || props.filters.stock || props.filters.servizi)
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
