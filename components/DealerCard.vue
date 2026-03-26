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
          class="text-[9px] sm:text-[10px] font-bold leading-snug px-2.5 py-1 rounded-md max-w-[min(100%,248px)]"
          :class="dealer.tipo_concessionario === 'ufficiale' ? 'bg-blue-50 text-blue-700 border border-blue-100' : dealer.tipo_concessionario === 'selezionato' ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-slate-100 text-slate-600 border border-slate-200'"
        >{{ badgeTipoLabel }}</span>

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
          <p class="text-[11px] font-medium text-slate-500 mt-0.5">
            <a
              v-if="mapsUrl && addressLine"
              :href="mapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[#8abf44] hover:underline"
              @click.stop
            >{{ addressLine }}</a>
            <span v-else>{{ dealer.indirizzo_completo || dealer.via || '—' }}</span>
          </p>
          <div v-if="telefonoHref || emailHref || sitoHref" class="mt-2 flex flex-col gap-1 text-[11px]">
            <a v-if="telefonoHref" :href="telefonoHref" class="text-slate-600 hover:text-[#8abf44]" @click.stop>{{ dealer.telefono }}</a>
            <a v-if="emailHref" :href="emailHref" class="text-slate-600 hover:text-[#8abf44] break-all" @click.stop>{{ dealer.email }}</a>
            <a
              v-if="sitoHref"
              :href="sitoHref"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[#8abf44] hover:underline break-all"
              @click.stop
            >{{ sitoLinkLabel }}</a>
          </div>
        </template>
        <template v-else-if="schedaDebug">
          <h3 class="font-app text-[18px] font-extrabold text-slate-900 leading-tight">{{ dealer.nome || '—' }}</h3>
          <p v-if="dealer.ragione_sociale && dealer.ragione_sociale !== dealer.nome" class="text-[10px] font-medium text-slate-400 mt-0.5">{{ dealer.ragione_sociale }}</p>
          <p class="text-[11px] font-medium text-slate-500 mt-1">
            <a
              v-if="mapsUrl && addressLine"
              :href="mapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[#8abf44] font-semibold hover:underline inline-flex items-center gap-1"
              @click.stop
            >
              <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              {{ addressLine }}
            </a>
            <span v-else>{{ addressLine || '—' }}</span>
          </p>
          <dl class="mt-3 space-y-1 text-[11px] text-slate-700">
            <div v-if="dealer.telefono"><dt class="font-bold text-slate-500 inline">Tel.</dt> <dd class="inline"><a v-if="telefonoHref" :href="telefonoHref" class="text-[#8abf44] hover:underline" @click.stop>{{ dealer.telefono }}</a><template v-else>{{ dealer.telefono }}</template></dd></div>
            <div v-if="dealer.email"><dt class="font-bold text-slate-500 inline">Email</dt> <dd class="inline"><a v-if="emailHref" :href="emailHref" class="text-[#8abf44] hover:underline break-all" @click.stop>{{ dealer.email }}</a><template v-else>{{ dealer.email }}</template></dd></div>
            <div v-if="sitoHref"><dt class="font-bold text-slate-500 inline">Sito</dt> <dd class="inline break-all"><a :href="sitoHref" target="_blank" rel="noopener noreferrer" class="text-[#8abf44] hover:underline" @click.stop>{{ sitoLabel }}</a></dd></div>
            <div v-if="dealer.contact_summary?.telefono && dealer.contact_summary.telefono !== dealer.telefono">
              <dt class="font-bold text-slate-500 inline">Tel. (riepilogo)</dt> <dd class="inline">{{ dealer.contact_summary.telefono }}</dd>
            </div>
          </dl>
          <p v-if="orariDisplay" class="text-[10px] text-slate-500 mt-2 leading-snug">{{ orariDisplay }}</p>
          <p class="text-[10px] font-bold text-amber-800 mt-2 uppercase tracking-wide">Modalità debug</p>
          <pre class="mt-1 text-[10px] leading-snug bg-slate-900 text-slate-100 p-2.5 rounded-lg overflow-x-auto max-h-56 overflow-y-auto whitespace-pre-wrap font-mono">{{ schedaDebugJson }}</pre>
        </template>
        <template v-else>
          <h3 class="font-app text-[18px] font-extrabold text-slate-900 leading-tight">{{ dealer.nome || '—' }}</h3>
          <p v-if="dealer.ragione_sociale && dealer.ragione_sociale !== dealer.nome" class="text-[10px] font-medium text-slate-400 mt-0.5">{{ dealer.ragione_sociale }}</p>
          <p v-if="addressLine" class="text-[11px] font-medium text-slate-600 mt-1.5">
            <a
              v-if="mapsUrl"
              :href="mapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-start gap-1.5 text-[#8abf44] font-semibold hover:underline"
              @click.stop
            >
              <svg class="w-3.5 h-3.5 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              <span>{{ addressLine }}<span class="text-slate-400 font-normal"> · Google Maps</span></span>
            </a>
            <span v-else class="inline-flex items-start gap-1.5 text-slate-600">
              <svg class="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              {{ addressLine }}
            </span>
          </p>
          <div class="mt-2 flex flex-col gap-1 text-[11px]">
            <a v-if="telefonoHref" :href="telefonoHref" class="font-semibold text-slate-700 hover:text-[#8abf44] inline-flex items-center gap-1.5 w-fit" @click.stop>
              <span class="text-slate-400 font-bold shrink-0">Tel.</span> {{ dealer.telefono }}
            </a>
            <a v-if="emailHref" :href="emailHref" class="font-semibold text-slate-700 hover:text-[#8abf44] break-all inline-flex items-start gap-1.5 w-fit" @click.stop>
              <span class="text-slate-400 font-bold shrink-0">Email</span> {{ dealer.email }}
            </a>
            <a
              v-if="sitoHref"
              :href="sitoHref"
              target="_blank"
              rel="noopener noreferrer"
              class="font-semibold text-[#8abf44] hover:underline inline-flex flex-col items-start gap-0.5 w-fit max-w-full"
              @click.stop
            >
              <span class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Sito web del concessionario</span>
              <span class="break-all text-[12px] leading-snug">{{ sitoLinkLabel }}</span>
            </a>
          </div>
          <p v-if="orariDisplay" class="text-[10px] text-slate-500 mt-2 leading-snug border-t border-slate-100 pt-2">{{ orariDisplay }}</p>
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
        <div
          v-if="dealer.citta && !addressLine"
          class="text-[12px] font-bold text-slate-500 flex items-center gap-1.5"
        >
          <a
            v-if="mapsUrl"
            :href="mapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 text-[#8abf44] hover:underline"
            @click.stop
          >
            <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            {{ dealer.citta }} ({{ dealer.provincia }})
          </a>
          <template v-else>
            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            {{ dealer.citta }} ({{ dealer.provincia }})
          </template>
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

      <!-- Inclusi nel prezzo -->
      <div v-if="promozioniList.length" class="flex flex-col gap-1.5">
        <span class="text-[9px] font-bold uppercase tracking-widest text-slate-400 shrink-0">Inclusi nel prezzo</span>
        <div class="flex flex-wrap gap-1.5">
          <span
            v-for="promo in promozioniList"
            :key="promo"
            class="bg-[#8abf44]/10 text-[#6b9435] border border-[#8abf44]/30 px-2.5 py-1 rounded-lg text-[11px] font-bold"
          >
            {{ promo }}
          </span>
        </div>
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
        <span>{{ isSelected ? 'Offerta bloccata' : 'Blocca offerta' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { dealerTipoBadgeLabel } from '~/utils/dealerTipoLabel'

const props = withDefaults(
  defineProps<{
    dealer: any
    motoPrezzo: number
    isSelected: boolean
    hasPreventivo?: boolean
    preventivoUrl?: string
    /** Marca della moto in scheda (es. Honda) per etichette dinamiche */
    marcaMoto?: string | null
    /** Da query `?debug=1` sulla scheda: mostra nome, contatti e JSON autorizzazioni */
    schedaDebug?: boolean
  }>(),
  { marcaMoto: '', schedaDebug: false }
)

const schedaDebugJson = computed(() => {
  if (!props.schedaDebug) return ''
  const d = props.dealer || {}
  return JSON.stringify(
    {
      id: d.id,
      nome: d.nome,
      tipo_concessionario: d.tipo_concessionario,
      telefono: d.telefono,
      email: d.email,
      sito_web: d.sito_web,
      url_scheda_honda_it: d.url_scheda_honda_it,
      via: d.via,
      citta: d.citta,
      provincia: d.provincia,
      cap: d.cap,
      indirizzo_completo: d.indirizzo_completo,
      marche_ufficiali: d.marche_ufficiali,
      marche_selezionate: d.marche_selezionate,
      marche_config: d.marche_config,
      ruoli_per_marca: d.ruoli_per_marca,
      fonti_marca_sito: d.fonti_marca_sito,
      contact_summary: d.contact_summary,
      google_place_id: d.google_place_id,
      coordinate_lat: d.coordinate_lat,
      coordinate_lng: d.coordinate_lng,
      orari_apertura: d.orari_apertura,
      stato_consegna: d.stato_consegna,
      test_ride: d.test_ride
    },
    null,
    2
  )
})

const badgeTipoLabel = computed(() =>
  dealerTipoBadgeLabel(props.dealer?.tipo_concessionario, props.marcaMoto)
)

function safeExternalUrl (raw: string | null | undefined): string | null {
  const t = String(raw ?? '').trim()
  if (!t) return null
  if (/^https?:\/\//i.test(t)) return t
  return `https://${t}`
}

const addressLine = computed(() => {
  const d = props.dealer || {}
  const full = String(d.indirizzo_completo || '').trim()
  if (full) return full
  const bits = [d.via, d.citta, d.provincia, d.cap]
    .map((x: unknown) => String(x || '').trim())
    .filter(Boolean)
  return bits.join(', ') || ''
})

const mapsUrl = computed((): string | null => {
  const d = props.dealer || {}
  const pid = String(d.google_place_id || '').trim()
  if (pid) {
    return `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(pid)}`
  }
  const lat = d.coordinate_lat
  const lng = d.coordinate_lng
  if (lat != null && lng != null && String(lat) !== '' && String(lng) !== '') {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`
  }
  const line = addressLine.value.trim()
  if (line) return `https://www.google.com/maps/search?q=${encodeURIComponent(line)}`
  const c = String(d.citta || '').trim()
  const p = String(d.provincia || '').trim()
  if (c || p) {
    return `https://www.google.com/maps/search?q=${encodeURIComponent([c, p].filter(Boolean).join(', '))}`
  }
  return null
})

const telefonoHref = computed(() => {
  const raw = String(props.dealer?.telefono || '').trim()
  if (!raw) return null
  const compact = raw.replace(/[^\d+]/g, '')
  if (!compact) return null
  return `tel:${compact}`
})

const emailHref = computed(() => {
  const e = String(props.dealer?.email || '').trim()
  if (!e) return null
  return `mailto:${e}`
})

function sitoFromFontiMarca (d: any): string {
  const raw = d?.fonti_marca_sito
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ''
  for (const v of Object.values(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const u = (v as Record<string, unknown>).url_scheda
      if (u != null && String(u).trim()) return String(u).trim()
    }
  }
  return ''
}

function firstNonEmptyStr (...vals: (string | null | undefined)[]): string {
  for (const v of vals) {
    const t = String(v ?? '').trim()
    if (t) return t
  }
  return ''
}

/** URL sito: root, poi riepilogo contatti, Honda, infine fonti marca. */
const sitoRaw = computed(() => {
  const d = props.dealer || {}
  return firstNonEmptyStr(
    d.sito_web,
    d.contact_summary?.sito_web,
    d.url_scheda_honda_it,
    sitoFromFontiMarca(d)
  )
})

const sitoHref = computed(() => safeExternalUrl(sitoRaw.value))

const sitoLabel = computed(() => {
  const u = sitoHref.value
  if (!u) return ''
  try {
    return u.replace(/^https?:\/\//i, '').replace(/\/$/, '')
  } catch {
    return u
  }
})

/** Testo visibile del link (hostname/path senza nascondere l’URL). */
const sitoLinkLabel = computed(() => {
  if (sitoLabel.value) return sitoLabel.value
  const r = sitoRaw.value.trim()
  if (r) return r.replace(/^https?:\/\//i, '').replace(/\/$/, '')
  return 'Sito web'
})

const orariDisplay = computed(() => {
  const raw = props.dealer?.orari_apertura
  if (raw == null || raw === '') return ''
  if (typeof raw === 'string') {
    const t = raw.trim()
    return t ? `Orari: ${t}` : ''
  }
  if (typeof raw === 'object') {
    try {
      const s = JSON.stringify(raw)
      return s && s !== '{}' ? `Orari: ${s}` : ''
    } catch {
      return ''
    }
  }
  return ''
})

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

const { getInclusiNelPrezzo, parsePromozioniToLabels } = useInclusiNelPrezzo()
const inclusiList = ref<{ id: string; chiave: string; label: string; ordine?: number }[]>([])
onMounted(async () => {
  inclusiList.value = await getInclusiNelPrezzo()
})

const promozioniList = computed<string[]>(() => {
  return parsePromozioniToLabels(props.dealer.promozioni, inclusiList.value)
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
