<template>
  <div class="min-h-screen bg-[#f8fafc] font-sans text-slate-900 antialiased pb-20">

    <!-- ═══ HEADER STICKY ═══ -->
    <header class="bg-white px-[1%] border-b border-slate-200 shadow-[0_1px_4px_rgba(0,0,0,0.06)] sticky top-0 z-[100]">
      <div class="flex items-center h-14 gap-3">

        <button @click="goBack"
          class="shrink-0 flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-400 hover:bg-slate-50 transition group"
          aria-label="Torna alle offerte">
          <svg class="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7"/></svg>
        </button>

        <NuxtLink to="/" class="shrink-0">
          <img src="/logo_prontomoto_test.svg" alt="ProntoMoto" class="h-7">
        </NuxtLink>

      </div>
      <!-- Riga stepper funnel -->
      <div class="flex items-center justify-center h-8 border-t border-slate-100">
        <FunnelStepper :current-step="3" />
      </div>
    </header>

    <!-- ═══ NESSUN DATO ═══ -->
    <div v-if="!prevData" class="text-center py-20 px-4">
      <div class="text-5xl mb-4">🏍️</div>
      <p class="text-slate-600 font-semibold text-lg mb-2">Nessuna selezione trovata</p>
      <p class="text-slate-400 text-sm mb-6">Torna alla scheda e seleziona almeno un rivenditore.</p>
      <NuxtLink to="/" class="inline-flex items-center gap-2 bg-[#8abf44] text-white px-6 py-2.5 rounded-full font-bold text-sm hover:bg-[#7aa83f] transition">
        Torna alla home
      </NuxtLink>
    </div>

    <!-- ═══ CONTENUTO ═══ -->
    <div v-else class="w-full grid grid-cols-1 xl:grid-cols-[360px_1fr] px-[1%] py-3 gap-5">

      <!-- Breadcrumb full width -->
      <nav aria-label="Breadcrumb" class="col-span-full text-[12px] text-slate-500 mb-2">
        <ol class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <li><NuxtLink to="/" class="hover:text-[#8abf44] font-medium">Home</NuxtLink></li>
          <span class="text-slate-300">/</span>
          <li><button @click="goBack" class="hover:text-[#8abf44] font-medium">{{ prevData.marca }} {{ prevData.modello }}</button></li>
          <span class="text-slate-300">/</span>
          <li><button @click="goBack" class="hover:text-[#8abf44] font-medium">Confronta offerte</button></li>
          <span class="text-slate-300">/</span>
          <li><span class="font-semibold text-slate-900">Richiesta preventivo</span></li>
        </ol>
      </nav>

      <!-- ═══ ASIDE STICKY ═══ -->
      <aside class="xl:sticky xl:top-[62px] h-fit flex flex-col gap-4">

        <!-- Immagine moto -->
        <div class="relative w-full h-[220px] bg-white rounded-[24px] flex items-center justify-center border border-slate-200 shadow-sm overflow-hidden p-4">
          <img
            v-if="prevData.immagine"
            :src="prevData.immagine"
            :alt="`${prevData.marca} ${prevData.modello} in offerta${prevData.citta ? ' a ' + prevData.citta : ''}`"
            class="w-full h-full object-contain"
            loading="lazy"
          >
          <div v-else class="text-6xl">🏍️</div>
        </div>

        <!-- Titolo aside -->
        <div>
          <span class="text-[11px] font-bold text-[#8abf44] tracking-widest uppercase">Ultimo step</span>
          <h1 class="font-app text-[26px] md:text-[30px] font-extrabold text-slate-900 leading-tight tracking-tight mt-1">
            Completa la richiesta per la tua moto nuova {{ prevData.marca }} {{ prevData.modello }}{{ prevData.citta ? ` a ${prevData.citta}` : '' }}
          </h1>
          <p class="text-sm font-medium text-slate-500 mt-2">
            Stai per contattare i
            <strong class="text-slate-900">{{ prevData.dealers?.length || 0 }} rivenditori</strong>{{ prevData.citta ? ` di ${prevData.citta} e provincia` : '' }}
            scelti per la tua <strong class="text-slate-900">{{ prevData.marca }} {{ prevData.modello }} nuova</strong>.
          </p>
        </div>

        <!-- Box garanzie -->
        <div class="bg-slate-50 border border-slate-200 rounded-[16px] p-4 space-y-3">
          <div class="flex items-center gap-2.5">
            <svg class="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
            <span class="text-xs font-semibold text-slate-700">Dati protetti e inviati solo ai dealer scelti.</span>
          </div>
          <div class="flex items-center gap-2.5">
            <svg class="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span class="text-xs font-semibold text-slate-700">Servizio 100% gratuito e senza vincoli.</span>
          </div>
        </div>
      </aside>

      <!-- ═══ MAIN FORM ═══ -->
      <main class="flex flex-col gap-10 min-w-0">

        <!-- Banner selezione qualità -->
        <div class="flex items-center gap-3 bg-[#8abf44]/5 border border-[#8abf44]/20 rounded-2xl px-4 py-3">
          <div class="flex items-center gap-1 shrink-0">
            <span v-for="i in 3" :key="i"
              class="w-2.5 h-2.5 rounded-full transition-all"
              :class="i <= (prevData.dealers?.length || 0) ? 'bg-[#8abf44]' : 'bg-slate-200'"
            ></span>
          </div>
          <div>
            <p class="text-[12px] font-bold text-slate-800">Hai selezionato {{ prevData.dealers?.length || 0 }} {{ (prevData.dealers?.length || 0) === 1 ? 'rivenditore' : 'rivenditori' }}</p>
            <p v-if="(prevData.dealers?.length || 0) < 3" class="text-[11px] font-medium text-slate-500 mt-0.5">
              Aggiungine un terzo per avere <span class="font-bold text-[#8abf44]">3 preventivi</span> — abbastanza per fare una scelta consapevole e risparmiare.
            </p>
          </div>
          <button @click="goBack"
            class="shrink-0 ml-auto text-[11px] font-bold text-slate-500 border border-slate-200 px-3 py-1.5 rounded-full hover:border-slate-400 hover:text-slate-800 transition whitespace-nowrap hidden sm:block">
            + Aggiungi rivenditore
          </button>
        </div>

        <!-- ── SEZIONE 1: Dealer cards ── -->
        <section>
          <div class="mb-5">
            <h2 class="font-app text-xl md:text-2xl font-extrabold text-slate-900">1. Cosa vuoi chiedere ai rivenditori?</h2>
            <p class="text-sm font-medium text-slate-500 mt-1">Seleziona le azioni e aggiungi un messaggio per i partner scelti.</p>
          </div>

          <div class="space-y-5">
            <DealerPreventivoCard
              v-for="(dealer, i) in prevData.dealers"
              :key="dealer.id"
              :dealer="dealer"
              :index="i"
              @update="onDealerUpdate"
            />
          </div>
        </section>

        <!-- ── SEZIONE 2: Contatti ── -->
        <section>
          <div class="mb-5">
            <h2 class="font-app text-xl md:text-2xl font-extrabold text-slate-900">2. I tuoi contatti</h2>
            <p class="text-sm font-medium text-slate-500 mt-1">Inserisci i dati solo una volta. Li invieremo in sicurezza ai dealer selezionati.</p>
          </div>

          <div class="bg-white border-2 border-slate-200 rounded-[20px] p-5 md:p-8 shadow-sm">

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
              <div>
                <label class="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Nome *</label>
                <input v-model="form.nome" type="text" class="form-input" placeholder="Il tuo nome">
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Cognome *</label>
                <input v-model="form.cognome" type="text" class="form-input" placeholder="Il tuo cognome">
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              <div>
                <label class="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Email *</label>
                <input v-model="form.email" type="email" class="form-input" placeholder="tua@email.com">
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Cellulare *</label>
                <div class="flex">
                  <div class="shrink-0 flex items-center justify-center px-4 bg-slate-50 border-2 border-r-0 border-slate-200 rounded-l-[16px] text-slate-500 font-bold text-[15px]">+39</div>
                  <input v-model="form.telefono" type="tel" class="form-input rounded-l-none" placeholder="333 1234567">
                </div>
              </div>
            </div>

            <!-- Permuta accordion -->
            <div class="border border-slate-200 rounded-[16px] p-5 bg-slate-50/50">
              <label class="flex items-center gap-3 cursor-pointer select-none">
                <input v-model="showPermuta" type="checkbox" class="custom-checkbox">
                <div>
                  <span class="text-[14px] font-bold text-slate-900 block">Hai un usato da dare in permuta?</span>
                  <span class="text-xs font-medium text-slate-500">I dealer potranno valutare la tua moto attuale.</span>
                </div>
              </label>

              <div v-if="showPermuta" class="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Marca</label>
                  <input v-model="form.permuta_marca" type="text" class="form-input" style="height:48px" placeholder="es. Honda">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Modello e Anno</label>
                  <input v-model="form.permuta_modello" type="text" class="form-input" style="height:48px" placeholder="es. Africa Twin 2020">
                </div>
              </div>
            </div>

          </div>
        </section>

        <!-- ── SEZIONE 3: Privacy + CTA ── -->
        <section class="mb-10">

          <!-- Disclaimer -->
          <div class="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 mb-5">
            <svg class="w-4 h-4 text-slate-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <p class="text-[11px] font-medium text-slate-500 leading-relaxed">
              <span class="font-bold text-slate-700">Stai inviando una richiesta di preventivo, non un ordine.</span>
              ProntoMoto trasmetterà il tuo interesse ai rivenditori selezionati. Non sei vincolato a nessun acquisto.
            </p>
          </div>

          <!-- Privacy base -->
          <label class="flex items-start gap-3 cursor-pointer select-none mb-3 p-2">
            <input v-model="form.privacy" type="checkbox" class="custom-checkbox mt-0.5">
            <span class="text-xs font-medium text-slate-500 leading-relaxed block">
              Ho letto e accetto l'<a href="/privacy" class="text-slate-900 font-bold underline">Informativa sulla Privacy</a>.
              Acconsento al trattamento dei dati personali per l'invio della richiesta ai rivenditori selezionati.
            </span>
          </label>

          <!-- Consenso telefono -->
          <label class="flex items-start gap-3 cursor-pointer select-none mb-6 p-2">
            <input v-model="form.condividi_telefono" type="checkbox" class="custom-checkbox mt-0.5">
            <span class="text-xs font-medium text-slate-500 leading-relaxed block">
              Autorizzo ProntoMoto a condividere il mio numero di telefono con il rivenditore
              <span class="font-bold text-slate-700">esclusivamente dopo che avrà inviato un preventivo ufficiale confermato</span>.
              Il rivenditore non avrà accesso ai miei dati prima di tale momento.
            </span>
          </label>

          <!-- Errore validazione -->
          <div v-if="submitError" class="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <svg class="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            <span class="text-[13px] font-semibold text-red-700">{{ submitError }}</span>
          </div>

          <!-- Successo -->
          <div v-if="submitted" class="bg-green-50 border-2 border-green-200 rounded-[20px] p-6 mb-4 text-center">
            <div class="text-4xl mb-3">🎉</div>
            <p class="text-[16px] font-extrabold text-green-800 mb-1">Richiesta inviata con successo!</p>
            <p class="text-[13px] font-medium text-green-600">Riceverai i preventivi via email. Il tuo numero sarà condiviso solo dopo conferma del preventivo.</p>
            <NuxtLink to="/" class="inline-flex items-center gap-2 mt-4 bg-[#8abf44] text-white px-6 py-2.5 rounded-full font-bold text-sm hover:bg-[#7aa83f] transition">
              Torna alla home
            </NuxtLink>
          </div>

          <!-- CTA invio -->
          <button
            v-if="!submitted"
            @click="submitForm"
            :disabled="submitting"
            class="w-full h-[64px] bg-slate-900 text-white rounded-[20px] font-extrabold text-[16px] uppercase tracking-wider shadow-[0_10px_30px_rgba(17,24,39,0.2)] hover:bg-[#8abf44] hover:shadow-[0_10px_30px_rgba(138,191,68,0.3)] hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-3 group disabled:opacity-60 disabled:pointer-events-none disabled:translate-y-0"
          >
            <svg v-if="submitting" class="animate-spin w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
            </svg>
            <span>{{ submitting ? 'Invio in corso...' : 'Invia Richiesta di Preventivo' }}</span>
            <svg v-if="!submitting" class="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
          </button>

          <p class="text-center text-[11px] font-medium text-slate-400 mt-3">
            Riceverai i preventivi via email · Il tuo numero sarà condiviso solo dopo conferma del preventivo
          </p>

        </section>

      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
const router = useRouter()

// ── Dati da sessionStorage ──
const prevData = ref<any>(null)

onMounted(() => {
  try {
    const raw = sessionStorage.getItem('preventivo_data')
    if (raw) prevData.value = JSON.parse(raw)
  } catch {}
})

// ── Form ──
const form = ref({
  nome: '',
  cognome: '',
  email: '',
  telefono: '',
  privacy: false,
  condividi_telefono: false,
  permuta_marca: '',
  permuta_modello: ''
})

const showPermuta = ref(false)
const submitting = ref(false)
const submitted = ref(false)
const submitError = ref('')

// Stato per ogni dealer: azioni selezionate + messaggio
const dealerUpdates = ref<Record<string, { actions: string[]; messaggio: string }>>({})

// ── Computed ──
const motoLabel = computed(() => {
  if (!prevData.value) return ''
  return `${prevData.value.marca} ${prevData.value.modello}`
})

// ── Navigazione ──
function goBack() {
  // Prova la URL esatta della scheda salvata al momento della navigazione
  try {
    const lastScheda = sessionStorage.getItem('lastSchedaRoute')
    if (lastScheda) {
      router.push(lastScheda)
      return
    }
  } catch {}
  // Fallback: ricostruisci la URL dalla scheda dai dati del preventivo
  if (prevData.value?.categoriaSlug && prevData.value?.slug) {
    router.push(`/${prevData.value.categoriaSlug}/${prevData.value.slug}`)
  } else {
    router.back()
  }
}

// ── Aggiornamento dealer ──
function onDealerUpdate(payload: { id: string; actions: string[]; messaggio: string }) {
  dealerUpdates.value[payload.id] = { actions: payload.actions, messaggio: payload.messaggio }
}

// ── Submit ──
async function submitForm() {
  submitError.value = ''

  // Validazione
  if (!form.value.nome.trim()) { submitError.value = 'Inserisci il tuo nome.'; return }
  if (!form.value.cognome.trim()) { submitError.value = 'Inserisci il tuo cognome.'; return }
  if (!form.value.email.trim() || !form.value.email.includes('@')) { submitError.value = 'Inserisci un\'email valida.'; return }
  if (!form.value.telefono.trim()) { submitError.value = 'Inserisci il tuo numero di cellulare.'; return }
  if (!form.value.privacy) { submitError.value = 'Devi accettare l\'informativa sulla privacy per procedere.'; return }

  submitting.value = true

  try {
    const nomeCliente = `${form.value.nome.trim()} ${form.value.cognome.trim()}`
    const telefonoCliente = '+39' + form.value.telefono.replace(/\s/g, '')
    const dealers = prevData.value?.dealers || []

    // Crea un lead per ogni dealer selezionato (come da API esistente)
    const promises = dealers.map((dealer: any) => {
      const upd = dealerUpdates.value[dealer.id] || { actions: ['preventivo'], messaggio: '' }
      const messaggioCompleto = [
        upd.actions.length ? `Azioni richieste: ${upd.actions.join(', ')}` : '',
        upd.messaggio ? `Messaggio: ${upd.messaggio}` : '',
        showPermuta.value && form.value.permuta_marca ? `Permuta: ${form.value.permuta_marca} ${form.value.permuta_modello}` : '',
        form.value.condividi_telefono ? 'Consenso condivisione telefono: sì' : ''
      ].filter(Boolean).join('\n')

      return $fetch('/api/lead/create', {
        method: 'POST',
        body: {
          nomeCliente,
          emailCliente: form.value.email.trim(),
          telefonoCliente,
          concessionarioId: dealer.id,
          motoId: prevData.value?.motoId || null,
          motoMarca: prevData.value?.marca || null,
          motoModello: prevData.value?.modello || null,
          messaggio: messaggioCompleto || null,
          tipoRichiesta: 'moto_nuova',
          fonte: 'preventivo_scheda',
          interesse: upd.actions.includes('test_ride') ? 'test_ride' : null,
          test_ride: upd.actions.includes('test_ride') ? 'si' : null
        }
      })
    })

    await Promise.all(promises)

    submitted.value = true
    sessionStorage.removeItem('preventivo_data')

  } catch (err: any) {
    submitError.value = err?.data?.statusMessage || err?.data?.message || err?.message || 'Errore durante l\'invio. Riprova tra qualche istante.'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.form-input {
  width: 100%;
  height: 56px;
  padding: 0 20px;
  border-radius: 16px;
  border: 2px solid #e2e8f0;
  background-color: #ffffff;
  color: #0f172a;
  font-size: 15px;
  font-weight: 500;
  font-family: 'Inter', sans-serif;
  transition: all 0.2s ease;
  outline: none;
}
.form-input:focus {
  border-color: #8abf44;
  box-shadow: 0 0 0 4px rgba(138, 191, 68, 0.1);
}
.form-input::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.custom-checkbox {
  appearance: none;
  width: 22px;
  height: 22px;
  min-width: 22px;
  border: 2px solid #cbd5e1;
  border-radius: 6px;
  background-color: white;
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
}
.custom-checkbox:checked {
  background-color: #8abf44;
  border-color: #8abf44;
}
.custom-checkbox:checked::after {
  content: '';
  position: absolute;
  left: 6px;
  top: 2px;
  width: 6px;
  height: 11px;
  border: solid white;
  border-width: 0 2.5px 2.5px 0;
  transform: rotate(45deg);
}
</style>
