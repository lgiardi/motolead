<template>
  <div
    :data-moto-id="moto._id || moto.id"
    class="bg-white p-4 rounded-2xl card-hover border border-slate-200 shadow-sm flex flex-col gap-3 cursor-pointer group w-full min-w-0"
    @click="$emit('open', moto)"
  >
    <div class="flex flex-col lg:flex-row gap-3">
      <div class="relative w-full lg:w-[220px] xl:w-[240px] h-[150px] bg-[#f8fafc] rounded-xl flex items-center justify-center shrink-0 border border-slate-100 overflow-hidden">
        <div class="absolute top-2 left-2 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full shadow-sm border border-slate-200 flex items-center gap-1.5">
          <img v-if="moto.logo_marca || moto.logoMarca" :src="moto.logo_marca || moto.logoMarca" :alt="moto.marca" class="h-3">
          <span class="text-[10px] font-bold text-slate-800">{{ moto.marca }}</span>
        </div>
        <div class="absolute top-2 right-2 flex flex-col items-end gap-1">
          <span class="bg-white/90 backdrop-blur border border-slate-200 shadow-sm px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-700 flex items-center gap-1">🇮🇹 <span>Italia</span></span>
          <span class="bg-prontoVerde text-white px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-sm">
            <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
            Export
          </span>
        </div>
        <img
          v-if="cardImage"
          :src="cardImage"
          :alt="`${moto.marca} ${moto.modello} in offerta`"
          class="w-full h-full object-contain p-2"
          loading="lazy"
        >
        <span v-else class="text-4xl text-slate-300">🏍️</span>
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
            <div class="w-3.5 h-3.5 rounded-full bg-red-600 border border-slate-200"></div>
            Colori
          </div>
          <div class="tooltip relative cursor-help">
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span class="tooltiptext">Tinte presenti nei saloni.</span>
          </div>
        </div>
        <div v-if="colori.length" class="space-y-1">
          <div v-for="(c, i) in colori.slice(0, 3)" :key="i" class="flex justify-between text-[11.5px]"><span class="text-slate-700">{{ c }}</span> <span class="font-extrabold text-slate-900">—</span></div>
        </div>
        <div v-else class="space-y-1">
          <div class="text-[11.5px] text-slate-500">—</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  moto: Record<string, any>
  cardImage: string
  cittaLabel: string
  offerteInCitta: number
  ufficiali: number
  multimarca: number
  prezzoLabel: string
  rataMensile: string | null
  stock: { pronta: number; inArrivo: number; ordinabili: number }
  promozioni: { km0: number; extraSconto: number; immatricolazione: number; accessori: number }
  servizi: { permuta: number; contovendita: number; finanziamento: number }
  colori: string[]
}>()

defineEmits<{ open: [moto: Record<string, any>] }>()
</script>
