<template>
  <div class="min-h-screen bg-[#f8fafc] font-sans text-slate-900 antialiased pb-[120px]">

    <!-- Header -->
    <header class="bg-white px-[1%] border-b border-slate-200 shadow-[0_1px_4px_rgba(0,0,0,0.06)] z-10 relative">
      <div class="flex items-center h-14 gap-3">
        <!-- Back -->
        <button @click="goBack" class="shrink-0 flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-400 hover:bg-slate-50 transition group" aria-label="Torna alla lista">
          <svg class="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7"></path></svg>
        </button>

        <!-- Logo -->
        <NuxtLink to="/" class="shrink-0">
          <AppLogo />
          <span class="font-extrabold text-slate-900 text-lg" style="display:none">Motodeep</span>
        </NuxtLink>

        <!-- Filtri chip -->
        <SchedaFilters
          v-if="moto"
          :marca-moto="moto.marca"
          :filters="chipFilters"
          :counts="dealerCounts"
          @update:filters="chipFilters = $event"
          @reset="resetFilters"
        />

        <!-- Geo pill -->
        <div v-if="moto" class="shrink-0 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full text-[11px] font-bold text-slate-700 hidden md:flex items-center gap-1.5 whitespace-nowrap">
          <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          {{ geoLabel || 'Italia' }}
        </div>
      </div>
      <!-- Riga stepper funnel -->
      <div class="flex items-center justify-center h-8 border-t border-slate-100">
        <FunnelStepper :current-step="2" />
      </div>
    </header>

    <!-- Skeleton loading -->
    <div v-if="loading" class="w-full grid grid-cols-1 xl:grid-cols-[minmax(0,40%)_minmax(0,1fr)] px-[1%] py-3 gap-5 xl:gap-6">
      <aside class="flex flex-col gap-3 min-w-0">
        <div class="h-8 bg-slate-200 rounded-xl animate-pulse w-3/4"></div>
        <div class="w-full h-[340px] bg-slate-200 rounded-2xl animate-pulse"></div>
        <div class="grid grid-cols-3 gap-2">
          <div v-for="i in 3" :key="i" class="h-16 bg-slate-200 rounded-xl animate-pulse"></div>
        </div>
      </aside>
      <main class="flex flex-col gap-4 min-w-0">
        <div class="h-6 bg-slate-200 rounded animate-pulse w-2/3"></div>
        <div class="h-10 bg-slate-200 rounded-xl animate-pulse w-full"></div>
        <div v-for="i in 3" :key="i" class="h-48 bg-slate-200 rounded-[24px] animate-pulse"></div>
      </main>
    </div>

    <!-- Errore -->
    <div v-else-if="error" class="text-center py-16 px-4">
      <p class="text-red-600 font-semibold text-lg mb-4">{{ error }}</p>
      <NuxtLink to="/" class="bg-[#8abf44] text-white px-6 py-2 rounded-full font-bold text-sm hover:bg-[#7aa83f] transition">Torna alla home</NuxtLink>
    </div>

    <!-- Contenuto principale -->
    <div v-else-if="moto" class="w-full grid grid-cols-1 xl:grid-cols-[minmax(0,40%)_minmax(0,1fr)] px-[1%] py-3 gap-5 xl:gap-6">

      <!-- Colonna moto (40%): titolo sopra la galleria, sticky senza scroll interno -->
      <aside class="h-fit flex flex-col gap-3 min-w-0 xl:sticky xl:top-4 xl:self-start">

        <!-- Titolo H1 (generato: marca + modello + geo + offerte e prezzi) -->
        <div>
          <h1 class="font-app text-[22px] font-extrabold text-slate-900 leading-tight tracking-tight">
            {{ sidebarTitoloH1 }}
          </h1>
          <p class="text-[11px] font-medium text-slate-400 mt-0.5">
            {{ moto.allestimento ? `${moto.allestimento} · ` : '' }}{{ moto.categoria }} · Moto nuova
          </p>
        </div>

        <MotoSchedaGallery
          :key="moto.id || moto._id"
          :cover-url="moto.immagineCopertina || ''"
          :gallery-urls="moto.immaginiGallery || []"
          :alt-base="`${moto.marca} ${moto.modello}`"
          :seo-text="moto.descrizioneScheda || ''"
          :brand-logo-url="moto.logo_marca || ''"
          :brand-name="moto.marca || ''"
          :colori="schedaColoriElenco"
        />

        <!-- 3 pill tecnici -->
        <div class="grid grid-cols-3 gap-2">
          <div class="bg-white text-slate-500 p-2.5 rounded-xl border border-slate-200 flex flex-col items-center text-center">
            <span class="text-[9px] font-bold uppercase tracking-widest text-slate-400">Potenza</span>
            <span class="font-extrabold text-slate-900 text-[13px] mt-0.5">{{ moto.potenza ? `${moto.potenza} cv` : '—' }}</span>
          </div>
          <div class="bg-white text-slate-500 p-2.5 rounded-xl border border-slate-200 flex flex-col items-center text-center">
            <span class="text-[9px] font-bold uppercase tracking-widest text-slate-400">Cilindrata</span>
            <span class="font-extrabold text-slate-900 text-[13px] mt-0.5">{{ moto.cilindrata ? `${moto.cilindrata} cc` : '—' }}</span>
          </div>
          <div class="bg-white text-slate-500 p-2.5 rounded-xl border border-slate-200 flex flex-col items-center text-center">
            <span class="text-[9px] font-bold uppercase tracking-widest text-slate-400">Peso</span>
            <span class="font-extrabold text-slate-900 text-[13px] mt-0.5">{{ moto.pesoASecco ? `${moto.pesoASecco} kg` : '—' }}</span>
          </div>
        </div>

        <!-- Box info selezione -->
        <div class="bg-white p-3 border border-slate-200 rounded-xl">
          <p class="text-[12px] font-medium text-slate-500 leading-relaxed">
            Seleziona fino a <span class="font-extrabold text-slate-900">5 rivenditori</span> e richiedi preventivi ufficiali in un click.
          </p>
        </div>
      </aside>

      <!-- Main content -->
      <main class="flex flex-col min-w-0">

        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="text-[12px] text-slate-500 mb-4">
          <ol class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <li><NuxtLink to="/" class="hover:text-[#8abf44] font-medium">Home</NuxtLink></li>
            <span class="text-slate-300">/</span>
            <li><NuxtLink :to="`/${categoriaSlug}`" class="hover:text-[#8abf44] font-medium">{{ moto.categoria }}</NuxtLink></li>
            <span v-if="geoLabel" class="text-slate-300">/</span>
            <li v-if="geoLabel"><NuxtLink :to="`/?provincia=${encodeURIComponent(geoLabel)}`" class="hover:text-[#8abf44] font-medium">{{ geoLabel }}</NuxtLink></li>
            <span class="text-slate-300">/</span>
            <li><span class="font-semibold text-slate-900">{{ moto.marca }} {{ moto.modello }}</span></li>
          </ol>
        </nav>

        <!-- H2 offerte attive -->
        <div class="mb-4">
          <div class="flex items-center gap-2.5 mb-2">
            <span class="relative flex h-3 w-3 shrink-0">
              <span class="animate-ping absolute h-full w-full rounded-full bg-[#8abf44] opacity-75"></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-[#8abf44]"></span>
            </span>
            <h2 class="font-app text-[22px] font-extrabold text-slate-900 leading-none tracking-tight">
              {{ offerteTitoloH2 }}
            </h2>
          </div>
          <p class="text-[13px] font-semibold text-slate-600 mt-1">
            {{ sottotitoloOfferte }}
          </p>
        </div>

        <!-- Banner privacy -->
        <div class="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mb-4">
          <svg class="w-4 h-4 text-slate-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/></svg>
          <div>
            <p class="text-[12px] font-bold text-slate-700">Confronto trasparente</p>
            <p class="text-[11px] font-medium text-slate-400 mt-0.5 leading-snug">Sede, contatti e link utili dei rivenditori sono mostrati per ogni offerta. La richiesta di preventivo anonima passa da ProntoMoto: i tuoi dati personali non vengono condivisi finché non lo decidi tu.</p>
          </div>
        </div>

        <!-- Lista dealer -->
        <div class="space-y-5">
          <DealerCard
            v-for="dealer in dealersFiltrati"
            :key="dealer.id"
            :dealer="dealer"
            :marca-moto="moto.marca"
            :moto-prezzo="moto.prezzo || 0"
            :is-selected="selectedIds.includes(dealer.id)"
            :scheda-debug="schedaDebugMode"
            @toggle="toggleDealer"
          />

          <!-- Nessun risultato filtri -->
          <div v-if="dealersFiltrati.length === 0" class="text-center py-12 text-slate-400">
            <p class="font-semibold">Nessun rivenditore corrisponde ai filtri selezionati.</p>
            <button @click="resetFilters" class="mt-3 text-[#8abf44] font-bold text-sm hover:underline">Rimuovi filtri</button>
          </div>
        </div>

        <SchedaFaqSection
          :items="schedaFaqItems"
          :titolo-breve="titoloMotoBreve"
        />
      </main>
    </div>

    <!-- Barra CTA fissa bottom -->
    <div v-if="moto && selectedIds.length > 0" class="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-200/80 p-4 md:p-5 z-[200] shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
      <div class="w-full flex items-center justify-between gap-4 px-[1%]">

        <!-- Contatore + dots -->
        <div class="flex flex-col shrink-0">
          <div class="flex items-center gap-1.5 mb-1">
            <span v-for="i in 3" :key="i" class="w-2.5 h-2.5 rounded-full transition-all" :class="i <= selectedIds.length ? 'bg-[#8abf44]' : 'bg-slate-200'"></span>
            <span class="text-[10px] font-bold text-slate-400 ml-1 uppercase tracking-widest">/ 3 consigliati</span>
          </div>
          <div class="text-[18px] md:text-[22px] font-extrabold text-slate-900 leading-tight">
            <span class="text-[#8abf44]">{{ selectedIds.length }}</span>
            {{ selectedIds.length === 1 ? ' rivenditore selezionato' : ' rivenditori selezionati' }}
          </div>
        </div>

        <!-- Tip centrale -->
        <div class="hidden md:flex flex-1 items-center justify-center">
          <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full px-4 py-2">
            <svg class="w-3.5 h-3.5 text-[#8abf44] shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span class="text-[12px] font-semibold text-slate-600">{{ tipMessage }}</span>
          </div>
        </div>

        <!-- CTA preventivo -->
        <button @click="goToPreventivo" class="shrink-0 h-[48px] md:h-[52px] px-6 md:px-8 bg-[#8abf44] text-white rounded-[14px] font-extrabold text-[13px] uppercase tracking-wide hover:brightness-105 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 shadow-[0_8px_25px_rgba(138,191,68,0.3)]">
          <span>Richiedi preventivi</span>
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"></path></svg>
        </button>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { provinciaItalianaToSigla } from '~/utils/italianProvinciaToRegione'
import { titoloSidebarH1, titoloOfferteH2, sottotitoloConteggioOfferte, titoloMotoScheda } from '~/utils/schedaTitoli'
import { buildSchedaFaqItems, isSchedaScooterCategory, schedaFaqJsonLd } from '~/utils/schedaFaq'

const props = defineProps<{
  moto: any
  loading: boolean
  error: string | null
  backUrl: string
  categoriaSlug: string
}>()

const router = useRouter()
const route = useRoute()

/** Query `?debug=1` o `?debug=true`: scheda in modalità debug (nome e dati grezzi visibili). */
const schedaDebugMode = computed(() => {
  const d = route.query.debug
  return d === '1' || d === 'true' || d === true
})

const chipFilters = ref({ tipologia: '', stock: '', servizi: '' })
const selectedIds = ref<string[]>([])

const geoLabel = computed(() => {
  const v = props.moto
  if (!v) return ''
  return ((v.provinciaSelezionata || v.cittaSelezionata || '') as string).toString().trim()
})

const sidebarTitoloH1 = computed(() => {
  const m = props.moto
  if (!m) return ''
  return titoloSidebarH1(m.marca, m.modello, geoLabel.value || null)
})

const offerteTitoloH2 = computed(() => {
  const m = props.moto
  if (!m) return ''
  return titoloOfferteH2(m.marca, m.modello, geoLabel.value || null)
})

const locationMatchesFilter = (concessionario: any, filtro: string) => {
  const qRaw = (filtro || '').toString().trim()
  if (!qRaw) return true
  const q = qRaw.toLowerCase()
  const citta = (concessionario.citta || '').toString().trim().toLowerCase()
  const comune = (concessionario.comune || '').toString().trim().toLowerCase()
  const provinciaRaw = (concessionario.provincia || '').toString().trim()
  const provincia = provinciaRaw.toLowerCase()
  const regione = (concessionario.regione || '').toString().trim().toLowerCase()
  const qSigla = provinciaItalianaToSigla(qRaw)?.toUpperCase() ?? null
  const dealerSigla = provinciaItalianaToSigla(provinciaRaw)?.toUpperCase() ?? null
  if (qSigla && dealerSigla && qSigla === dealerSigla) return true
  if (q.length === 2 && /^[a-z]{2}$/.test(q)) {
    const two = provinciaRaw.replace(/\s/g, '').toUpperCase()
    if (two.length === 2 && two === q.toUpperCase()) return true
  }
  return citta === q || comune === q || provincia === q
    || citta.includes(q) || comune.includes(q) || provincia.includes(q)
    || (regione && (regione === q || regione.includes(q)))
}

// Base: rivenditori collegati a questa moto. Con filtro geografico, stessa logica della lista home.
const rivenditoriCollegati = computed(() => {
  const raw = props.moto?.concessionari
  const tutti = Array.isArray(raw) ? raw : []
  const filtro = geoLabel.value
  if (!filtro) return tutti
  return tutti.filter((d: any) => locationMatchesFilter(d, filtro))
})

const dealerCounts = computed(() => {
  const dealers = rivenditoriCollegati.value
  return {
    ufficiali: dealers.filter((d: any) => d.tipo_concessionario === 'ufficiale').length,
    selezionati: dealers.filter((d: any) => d.tipo_concessionario === 'selezionato').length,
    multimarca: dealers.filter((d: any) => d.tipo_concessionario === 'multimarca').length
  }
})

// Offerte attive = rivenditori collegati filtrati (il numero offerte coincide con il numero di rivenditori)
const dealersFiltrati = computed(() => {
  const dealers = rivenditoriCollegati.value
  return dealers.filter((d: any) => {
    if (chipFilters.value.tipologia && d.tipo_concessionario !== chipFilters.value.tipologia) return false
    if (chipFilters.value.stock && d.stato_consegna !== chipFilters.value.stock) return false
    if (chipFilters.value.servizi === 'test_ride' && !d.test_ride) return false
    if (chipFilters.value.servizi === 'permuta' && !d.permuta) return false
    return true
  })
})

const sottotitoloOfferte = computed(() =>
  sottotitoloConteggioOfferte(dealersFiltrati.value.length, geoLabel.value || null)
)

const isSchedaScooter = computed(() =>
  isSchedaScooterCategory(props.categoriaSlug, props.moto?.categoria)
)

/** Prezzo minimo dalle offerte visibili (stessi dealer filtrati), fallback listino */
const prezzoMinOfferte = computed((): number | null => {
  const m = props.moto
  if (!m) return null
  const dealers = dealersFiltrati.value
  const prezzi = dealers
    .map((d: any) => {
      const p = d.prezzo_speciale ?? m.prezzo
      if (p == null || p === '') return NaN
      const n = Number(p)
      return Number.isFinite(n) && n > 0 ? n : NaN
    })
    .filter((n: number) => !Number.isNaN(n))
  if (prezzi.length) return Math.min(...prezzi)
  const base = m.prezzo != null && m.prezzo !== '' ? Number(m.prezzo) : NaN
  return Number.isFinite(base) && base > 0 ? base : null
})

const schedaFaqItems = computed(() => {
  const m = props.moto
  if (!m) return []
  return buildSchedaFaqItems({
    marca: m.marca,
    modello: m.modello,
    geoLabel: geoLabel.value || null,
    prezzoMin: prezzoMinOfferte.value,
    isScooter: isSchedaScooter.value
  })
})

/** Colori catalogo per sidebar scheda (jsonb `moto.colori`, fallback `colore`). */
const schedaColoriElenco = computed(() => {
  const m = props.moto
  if (!m) return []
  const arr = m.colori
  if (Array.isArray(arr) && arr.length) return arr
  const col = m.colore
  if (col == null || col === '') return []
  if (typeof col === 'string') {
    const t = col.trim()
    if (!t) return []
    try {
      const j = JSON.parse(t)
      if (Array.isArray(j)) return j
    } catch {
      /* testo semplice */
    }
    return [t]
  }
  return []
})

const titoloMotoBreve = computed(() => {
  const m = props.moto
  if (!m) return ''
  return titoloMotoScheda(m.marca, m.modello)
})

useHead(() => {
  if (!props.moto || schedaFaqItems.value.length === 0) return {}
  return {
    script: [
      {
        type: 'application/ld+json',
        key: 'scheda-faq-jsonld',
        children: JSON.stringify(schedaFaqJsonLd(schedaFaqItems.value))
      }
    ]
  }
})

function goBack() {
  // Prova prima la URL salvata dalla lista (con filtri + scroll)
  try {
    const lastList = sessionStorage.getItem('lastListRoute')
    if (lastList) {
      router.push(lastList)
      return
    }
  } catch {}
  // Fallback: router.back() se c'è history, altrimenti home
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}

function resetFilters() {
  chipFilters.value = { tipologia: '', stock: '', servizi: '' }
}

function toggleDealer(id: string) {
  const idx = selectedIds.value.indexOf(id)
  if (idx > -1) {
    selectedIds.value.splice(idx, 1)
  } else {
    if (selectedIds.value.length >= 5) {
      alert('Massimo 5 rivenditori selezionabili. Deseleziona uno per aggiungerne un altro.')
      return
    }
    selectedIds.value.push(id)
  }
}

const tipMessages: Record<number, string> = {
  1: 'Aggiungi un secondo rivenditore per avere un termine di confronto',
  2: 'Un terzo preventivo ti dà abbastanza dati per scegliere la migliore offerta',
  3: 'Ottimo — con 3 preventivi puoi fare una scelta consapevole e risparmiare',
  4: 'Stai confrontando 4 offerte — già più del necessario per decidere bene',
  5: 'Hai raggiunto il massimo. Procedi e confronta le risposte.'
}

const tipMessage = computed(() => tipMessages[selectedIds.value.length] || tipMessages[3])

function goToPreventivo() {
  if (!props.moto || selectedIds.value.length === 0) return
  const dealers = rivenditoriCollegati.value.filter((d: any) => selectedIds.value.includes(d.id))
  // Salva la URL della scheda così il preventivo può tornare qui
  try {
    sessionStorage.setItem('lastSchedaRoute', route.fullPath)
  } catch {}
  const payload = {
    motoId: props.moto.id,
    marca: props.moto.marca,
    modello: props.moto.modello,
    allestimento: props.moto.allestimento,
    immagine: props.moto.immagineCopertina,
    prezzo: props.moto.prezzo,
    citta: geoLabel.value || props.moto.cittaSelezionata,
    categoriaSlug: props.categoriaSlug,
    slug: route.params.slug,
    dealers: dealers.map((d: any) => ({
      id: d.id,
      tipo: d.tipo_concessionario,
      prezzo: d.prezzo_speciale || props.moto.prezzo,
      promozioni: d.promozioni,
      test_ride: d.test_ride,
      permuta: d.permuta
    }))
  }
  sessionStorage.setItem('preventivo_data', JSON.stringify(payload))
  router.push('/preventivo')
}
</script>
