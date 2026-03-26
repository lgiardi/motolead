<template>
  <div class="bg-white border-2 border-slate-200 rounded-[20px] p-5 md:p-6 shadow-sm">

    <!-- Header: badge tipo + nome oscurato + prezzo -->
    <div class="flex items-center justify-between mb-4 border-b border-slate-100 pb-4">
      <div>
        <span
          class="text-[9px] sm:text-[10px] font-bold leading-snug px-2 py-1 rounded-md max-w-[min(100%,248px)]"
          :class="dealer.tipo === 'ufficiale'
            ? 'bg-blue-50 text-blue-700 border border-blue-100'
            : dealer.tipo === 'selezionato'
            ? 'bg-amber-50 text-amber-700 border border-amber-100'
            : 'bg-slate-100 text-slate-600 border border-slate-200'"
        >{{ badgeTipoLabel }}</span>

        <div class="flex items-center gap-2 mt-1.5">
          <h3 class="font-bold text-slate-900 text-[16px] select-none" style="filter:blur(4px)">Nome Rivenditore</h3>
          <div class="relative group shrink-0">
            <button
              class="w-4 h-4 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
              aria-label="Info nome rivenditore">
              <svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </button>
            <div class="absolute left-0 top-6 z-30 w-56 bg-slate-900 text-white text-[11px] font-medium leading-relaxed rounded-xl px-3 py-2.5 shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150">
              Visibile dopo che il rivenditore avrà inviato il preventivo ufficiale confermato.
              <div class="absolute -top-1.5 left-3 w-3 h-3 bg-slate-900 rotate-45 rounded-sm"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="text-right hidden sm:block">
        <span class="text-xs font-bold text-slate-500 block">Prezzo di partenza</span>
        <span class="text-[15px] font-black text-slate-900">€ {{ formatPrice(dealer.prezzo) }}</span>
      </div>
    </div>

    <!-- Inclusi nel prezzo e servizi -->
    <div v-if="promozioniList.length || dealer.test_ride || dealer.permuta" class="bg-slate-50 border border-slate-100 rounded-[12px] p-3 mb-5">
      <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Inclusi nel prezzo e servizi</p>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="promo in promozioniList"
          :key="promo"
          class="bg-[#8abf44]/10 text-[#6b9435] border border-[#8abf44]/30 px-2.5 py-1 rounded-lg text-[11px] font-bold"
        >
          {{ promo }}
        </span>
        <span v-if="dealer.test_ride"
          class="bg-white border border-slate-200 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold shadow-sm">
          🏍️ Test Ride Disponibile
        </span>
        <span v-if="dealer.permuta"
          class="bg-white border border-slate-200 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold shadow-sm">
          🔄 Valuta Permuta
        </span>
      </div>
    </div>

    <!-- Action toggles -->
    <div class="flex flex-wrap gap-2.5 mb-5">

      <button
        class="action-toggle"
        :class="{ active: selectedActions.includes('preventivo') }"
        @click="toggleAction('preventivo')">
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
        Preventivo Ufficiale
      </button>

      <button
        class="action-toggle"
        :class="{ active: selectedActions.includes('appuntamento') }"
        @click="toggleAction('appuntamento')">
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        Prenota Appuntamento
      </button>

      <button
        v-if="dealer.test_ride"
        class="action-toggle"
        :class="{ active: selectedActions.includes('test_ride') }"
        @click="toggleAction('test_ride')">
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
        Richiedi Test Ride
      </button>

      <button
        class="action-toggle"
        :class="{ active: selectedActions.includes('finanziamento') }"
        @click="toggleAction('finanziamento')">
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
        Richiedi Finanziamento
      </button>

    </div>

    <!-- Textarea messaggio -->
    <textarea
      v-model="messaggio"
      class="dealer-msg"
      :placeholder="`Scrivi un messaggio a questo rivenditore (es. 'Vorrei la versione nera', 'Siete aperti sabato mattina?')...`"
      @input="emitUpdate"
    ></textarea>

  </div>
</template>

<script setup lang="ts">
import { dealerTipoBadgeLabel } from '~/utils/dealerTipoLabel'

const props = withDefaults(
  defineProps<{
    dealer: any
    index: number
    marcaMoto?: string | null
  }>(),
  { marcaMoto: '' }
)

const badgeTipoLabel = computed(() =>
  dealerTipoBadgeLabel(props.dealer?.tipo, props.marcaMoto)
)

const emit = defineEmits<{
  (e: 'update', payload: { id: string; actions: string[]; messaggio: string }): void
}>()

// Preventivo Ufficiale attivo di default
const selectedActions = ref<string[]>(['preventivo'])
const messaggio = ref('')

const { getInclusiNelPrezzo, parsePromozioniToLabels } = useInclusiNelPrezzo()
const inclusiList = ref<{ id: string; chiave: string; label: string; ordine?: number }[]>([])
onMounted(async () => {
  inclusiList.value = await getInclusiNelPrezzo()
})

const promozioniList = computed<string[]>(() => {
  return parsePromozioniToLabels(props.dealer.promozioni, inclusiList.value)
})

function toggleAction(key: string) {
  const idx = selectedActions.value.indexOf(key)
  if (idx > -1) {
    selectedActions.value.splice(idx, 1)
  } else {
    selectedActions.value.push(key)
  }
  emitUpdate()
}

function emitUpdate() {
  emit('update', {
    id: props.dealer.id,
    actions: [...selectedActions.value],
    messaggio: messaggio.value
  })
}

function formatPrice(val: number | null | undefined): string {
  if (!val) return '—'
  return val.toLocaleString('it-IT')
}
</script>

<style scoped>
.action-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  border: 2px solid #e2e8f0;
  background: #ffffff;
  color: #64748b;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  font-family: 'Inter', sans-serif;
}
.action-toggle:hover {
  border-color: #94a3b8;
  color: #334155;
}
.action-toggle.active {
  border-color: #111827;
  background: #111827;
  color: #ffffff;
}

textarea.dealer-msg {
  width: 100%;
  min-height: 80px;
  padding: 14px 18px;
  border-radius: 12px;
  border: 2px solid transparent;
  background-color: #f1f5f9;
  color: #334155;
  font-size: 13px;
  font-weight: 500;
  font-family: 'Inter', sans-serif;
  transition: all 0.2s ease;
  outline: none;
  resize: vertical;
  line-height: 1.5;
}
textarea.dealer-msg:focus {
  border-color: #cbd5e1;
  background-color: #ffffff;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
}
textarea.dealer-msg::placeholder {
  color: #94a3b8;
}
</style>
