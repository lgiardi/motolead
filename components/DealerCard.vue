<template>
  <div
    class="bg-white rounded-[24px] border-2 p-5 md:p-6 flex flex-col lg:flex-row gap-6 transition-all duration-300"
    :class="isSelected ? 'border-[#8abf44] bg-green-50/30 shadow-[0_0_0_4px_rgba(138,191,68,0.10)]' : 'border-slate-200 cursor-pointer hover:border-slate-300'"
    @click="!hasPreventivo && toggleSelect()"
  >
    <!-- Colonna sinistra: info dealer -->
    <div class="w-full lg:w-[260px] shrink-0 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-slate-100 pb-5 lg:pb-0 lg:pr-6">

      <!-- Badge tipo + stato preventivo -->
      <div class="flex items-center gap-2 flex-wrap">
        <span
          class="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md"
          :class="dealer.tipo_concessionario === 'ufficiale' ? 'bg-blue-50 text-blue-700 border border-blue-100' : dealer.tipo_concessionario === 'selezionato' ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-slate-100 text-slate-600 border border-slate-200'"
        >{{ dealer.tipo_concessionario === 'ufficiale' ? 'Ufficiale' : dealer.tipo_concessionario === 'selezionato' ? 'Selezionato' : 'Multimarca' }}</span>

        <span v-if="hasPreventivo" class="bg-[#8abf44]/10 text-[#8abf44] border border-[#8abf44]/30 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-md flex items-center gap-1">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
          Preventivo confermato
        </span>
      </div>

      <!-- Nome dealer -->
      <div>
        <template v-if="hasPreventivo">
          <p class="text-[10px] font-bold text-[#8abf44] flex items-center gap-1 mb-1">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 11V7a4 4 0 0 1 8 0v4M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/></svg>
            Identità verificata e svelata
          </p>
          <h3 class="font-app text-[18px] font-extrabold text-slate-900 leading-tight">{{ dealer.nome }}</h3>
          <p class="text-[11px] font-medium text-slate-500 mt-0.5">{{ dealer.indirizzo_completo || dealer.via }}</p>
        </template>
        <template v-else>
          <div class="flex items-center gap-2">
            <h3 class="font-app text-[18px] font-extrabold text-slate-900 leading-tight select-none" style="filter:blur(5px)">Nome Rivenditore</h3>
            <div class="relative group shrink-0">
              <button class="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition" aria-label="Info visibilità nome">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </button>
              <div class="absolute left-0 top-7 z-30 w-64 bg-slate-900 text-white text-[11px] font-medium leading-relaxed rounded-xl px-3 py-2.5 shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150">
                <p class="font-bold text-white mb-1">Perché è oscurato?</p>
                <p class="text-slate-300">Il nome sarà visibile <span class="text-[#8abf44] font-bold">solo dopo che avrà inviato il preventivo ufficiale</span> confermato.</p>
                <div class="absolute -top-1.5 left-3 w-3 h-3 bg-slate-900 rotate-45 rounded-sm"></div>
              </div>
            </div>
          </div>
          <p v-if="dealer.tipo_concessionario === 'ufficiale'" class="text-[11px] font-bold text-[#8abf44] mt-1.5 flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-[#8abf44] animate-pulse"></span> Risponde in ~ 2 ore
          </p>
          <p v-else class="text-[11px] font-bold text-slate-400 mt-1.5 flex items-center gap-1.5">Risponde in ~ 24 ore</p>
        </template>
      </div>

      <!-- Rating + città -->
      <div class="mt-auto space-y-2 pt-4">
        <div v-if="dealer.rating_medio" class="text-[12px] font-bold text-slate-600 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-900" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
          {{ dealer.rating_medio }} <span class="font-medium text-slate-500">({{ dealer.numero_recensioni }} recensioni)</span>
        </div>
        <div v-if="dealer.citta" class="text-[12px] font-bold text-slate-500 flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          {{ dealer.citta }} ({{ dealer.provincia }})
        </div>
      </div>
    </div>

    <!-- Colonna centrale: tags/promozioni -->
    <div class="flex-1 flex flex-col justify-center gap-3">

      <!-- Preventivo ricevuto: testo preventivo -->
      <div v-if="hasPreventivo && dealer.testo_preventivo" class="bg-[#8abf44]/5 border border-[#8abf44]/20 rounded-xl p-3">
        <p class="text-[10px] font-bold text-[#8abf44] uppercase tracking-widest mb-1.5">Preventivo ufficiale inviato</p>
        <p class="text-[12px] font-semibold text-slate-700 leading-relaxed">"{{ dealer.testo_preventivo }}"</p>
      </div>

      <!-- Stock (v-if / v-else-if adiacenti) -->
      <div class="flex flex-wrap gap-2 items-center">
        <template v-if="statoConsegna === 'in_pronta_consegna'">
          <!-- Un solo elemento: Pronta consegna + pallino/i colore + nome (niente duplicati sotto) -->
          <span class="bg-green-50 text-green-800 border border-green-200 px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-2 flex-wrap max-w-full">
            <span class="inline-flex items-center gap-1.5 shrink-0">
              <svg class="w-3.5 h-3.5 shrink-0 text-green-700" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg>
              Pronta consegna
            </span>
            <template v-if="coloriPerDisplay.length">
              <span class="text-green-500/80 font-normal hidden sm:inline" aria-hidden="true">·</span>
              <span class="inline-flex items-center gap-x-2 gap-y-1 flex-wrap text-green-900">
                <template v-for="(col, i) in coloriPerDisplay" :key="col.nome + '-' + i">
                  <span class="inline-flex items-center gap-1.5">
                    <span
                      class="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/10"
                      :style="{ backgroundColor: col.hexDisplay }"
                    />
                    <span>{{ col.nome }}</span>
                  </span>
                  <span v-if="i < coloriPerDisplay.length - 1" class="text-green-600/70 font-normal">,</span>
                </template>
              </span>
            </template>
          </span>
        </template>
        <span v-else-if="statoConsegna === 'km0'" class="bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg>
          Km 0
        </span>
        <span v-else-if="statoConsegna === 'in_arrivo'" class="bg-slate-50 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-full text-[11px] font-bold">In arrivo</span>
        <span v-else class="bg-slate-50 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-full text-[11px] font-bold">Su ordinazione</span>
      </div>

      <!-- Colore/i: solo se NON pronta consegna (lì è già tutto nel badge sopra) -->
      <div
        v-if="coloriList.length && statoConsegna !== 'in_pronta_consegna'"
        class="flex flex-wrap items-center gap-2 pt-0.5"
      >
        <span class="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 shrink-0">{{ coloriNonProntaTitolo }}</span>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="(col, idx) in coloriPerDisplay"
            :key="col.nome + '-' + idx"
            class="inline-flex items-center gap-1.5 bg-slate-50 text-slate-800 px-3 py-1.5 rounded-full text-[11px] font-bold border"
            :class="col.inSalone ? 'border-slate-200' : 'border-dashed border-slate-300'"
          >
            <span
              class="w-3.5 h-3.5 rounded-full border shrink-0"
              :style="{ backgroundColor: col.inSalone ? col.hexDisplay : 'transparent', borderColor: col.hexDisplay }"
            />
            {{ col.nome }}
            <span class="text-[10px] font-semibold text-slate-500">({{ col.inSalone ? 'disponibile' : 'su ordinazione' }})</span>
          </span>
        </div>
      </div>

      <!-- Promozioni -->
      <div v-if="promozioniList.length" class="flex flex-wrap gap-2">
        <span v-for="promo in promozioniList" :key="promo" class="bg-slate-900 text-white px-3 py-1.5 rounded-full text-[11px] font-bold">{{ promo }}</span>
      </div>

      <!-- Servizi -->
      <div v-if="serviziList.length" class="flex flex-wrap gap-2">
        <span v-for="srv in serviziList" :key="srv" class="bg-slate-50 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-full text-[11px] font-bold">{{ srv }}</span>
      </div>
    </div>

    <!-- Colonna destra: prezzo + CTA -->
    <div class="w-full lg:w-[180px] shrink-0 flex flex-col justify-center items-start lg:items-end text-left lg:text-right border-t lg:border-t-0 lg:border-l border-slate-100 pt-5 lg:pt-0 lg:pl-6 gap-3">
      <div>
        <p class="font-app text-[28px] md:text-[32px] font-extrabold text-slate-900 leading-none tracking-tight">
          € {{ formatPrice(prezzoEffettivo) }}
        </p>
        <p v-if="dealer.prezzo_speciale && dealer.prezzo_speciale < motoPrezzo" class="text-[11px] font-bold text-[#8abf44] mt-1">
          Sconto: <span class="font-black">-{{ formatPrice(motoPrezzo - dealer.prezzo_speciale) }}€</span>
        </p>
        <p class="text-[12px] font-bold text-slate-500 mt-1">da <span class="text-sm font-black text-[#8abf44]">€ {{ rataEstimata }}</span> / mese</p>
      </div>

      <!-- CTA preventivo ricevuto -->
      <NuxtLink v-if="hasPreventivo" :to="preventivoUrl" class="w-full h-[48px] bg-[#8abf44] text-white rounded-[14px] font-extrabold text-[13px] uppercase tracking-wide transition-all mt-2 flex items-center justify-center gap-2 hover:bg-[#8abf44]/90 shadow-sm">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        Prenota appuntamento
      </NuxtLink>

      <!-- CTA selezione -->
      <button v-else
        class="w-full h-[48px] border-2 rounded-[14px] font-extrabold text-[13px] uppercase tracking-wide transition-all mt-2 flex items-center justify-center gap-1.5 pointer-events-none"
        :class="isSelected ? 'bg-[#8abf44] text-white border-[#8abf44] shadow-[0_4px_12px_rgba(138,191,68,0.3)]' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'"
      >
        <svg v-if="isSelected" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg>
        <span v-else class="text-lg leading-none mb-0.5">+</span>
        <span>{{ isSelected ? 'Selezionato' : 'Seleziona' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  dealer: any
  motoPrezzo: number
  isSelected: boolean
  hasPreventivo?: boolean
  preventivoUrl?: string
}>()

const emit = defineEmits<{
  (e: 'toggle', id: string): void
}>()

function toggleSelect() {
  emit('toggle', props.dealer.id)
}

const statoConsegna = computed(() => props.dealer.stato_consegna || 'ordinabili')

const prezzoEffettivo = computed(() => props.dealer.prezzo_speciale || props.motoPrezzo || 0)

const rataEstimata = computed(() => {
  const p = prezzoEffettivo.value
  if (!p) return '—'
  return Math.round(p / 72).toLocaleString('it-IT')
})

function formatPrice(val: number | null | undefined): string {
  if (!val) return '—'
  return val.toLocaleString('it-IT')
}

const promozioniList = computed<string[]>(() => {
  const p = props.dealer.promozioni
  if (!p) return []
  if (Array.isArray(p)) return p.filter(Boolean)
  if (typeof p === 'string') {
    try { return JSON.parse(p) } catch { return [p] }
  }
  return []
})

const serviziList = computed<string[]>(() => {
  const list: string[] = []
  if (props.dealer.test_ride) list.push('Test Ride Disponibile')
  if (props.dealer.permuta) list.push('Valuta Permuta')
  return list
})

/** Hex per nome colore comune (quando il DB non ha hex o ha solo il placeholder grigio). */
const NOME_TO_HEX: Record<string, string> = {
  nero: '#171717',
  bianco: '#f8fafc',
  rosso: '#dc2626',
  blu: '#2563eb',
  grigio: '#64748b',
  argento: '#94a3b8',
  giallo: '#eab308',
  verde: '#16a34a',
  arancione: '#ea580c',
  marrone: '#78350f'
}

function hexFromNome (nome: string): string {
  const key = nome.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return NOME_TO_HEX[key] || '#94a3b8'
}

const GENERIC_HEX = new Set(['', '#94a3b8', '#cbd5e1'])

function hexForDot (nome: string, hex: string): string {
  const h = (hex || '').trim().toLowerCase()
  if (h && !GENERIC_HEX.has(h)) return hex.trim()
  return hexFromNome(nome)
}

function parseColoreSingolo (
  raw: unknown,
  prontaConsegna: boolean
): { nome: string; hex: string; inSalone: boolean }[] {
  if (raw == null || raw === '') return []
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (!t) return []
    try {
      const j = JSON.parse(t)
      return parseColoreSingolo(j, prontaConsegna)
    } catch {
      return [{ nome: t, hex: hexFromNome(t), inSalone: prontaConsegna }]
    }
  }
  if (Array.isArray(raw)) {
    const out: { nome: string; hex: string; inSalone: boolean }[] = []
    for (const item of raw) {
      if (typeof item === 'string' && item.trim()) {
        const n = item.trim()
        out.push({ nome: n, hex: hexFromNome(n), inSalone: prontaConsegna })
        continue
      }
      if (item && typeof item === 'object') {
        const nome = String((item as any).nome || (item as any).name || '').trim()
        if (!nome) continue
        const explicitIn = (item as any).in_salone === true || (item as any).inSalone === true
        const explicitOut = (item as any).in_salone === false || (item as any).inSalone === false
        const rawHex = String((item as any).hex || (item as any).color || '').trim()
        out.push({
          nome,
          hex: rawHex && !GENERIC_HEX.has(rawHex.toLowerCase()) ? rawHex : hexFromNome(nome),
          inSalone: prontaConsegna ? !explicitOut : explicitIn
        })
      }
    }
    return out
  }
  if (typeof raw === 'object' && raw !== null) {
    const o = raw as Record<string, unknown>
    const nome = String(o.nome || o.name || '').trim()
    if (!nome) return []
    const explicitIn = o.in_salone === true || o.inSalone === true
    const explicitOut = o.in_salone === false || o.inSalone === false
    const rawHex = String(o.hex || o.color || '').trim()
    return [{
      nome,
      hex: rawHex && !GENERIC_HEX.has(rawHex.toLowerCase()) ? rawHex : hexFromNome(nome),
      inSalone: prontaConsegna ? !explicitOut : explicitIn
    }]
  }
  return []
}

/** Colori da `colori` (preferito) o `colore` (legacy), come in lista / API moto_concessionari. */
const coloriList = computed<{ nome: string; hex: string; inSalone: boolean }[]>(() => {
  const pronta = statoConsegna.value === 'in_pronta_consegna'
  let coloriRaw: unknown = props.dealer.colori
  if (typeof coloriRaw === 'string') {
    try {
      coloriRaw = JSON.parse(coloriRaw)
    } catch {
      coloriRaw = null
    }
  }
  if (Array.isArray(coloriRaw) && coloriRaw.length) {
    return parseColoreSingolo(coloriRaw, pronta)
  }
  return parseColoreSingolo(props.dealer.colore, pronta)
})

const coloriPerDisplay = computed(() =>
  coloriList.value.map((c) => ({
    nome: c.nome,
    hexDisplay: hexForDot(c.nome, c.hex),
    inSalone: c.inSalone
  }))
)

const coloriNonProntaTitolo = computed(() =>
  coloriList.value.length > 1 ? 'Colori' : 'Colore'
)
</script>
