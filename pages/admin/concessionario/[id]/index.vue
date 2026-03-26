<template>
  <div class="min-h-screen bg-gray-50">
    <AppHeader variant="admin" />

    <main class="max-w-4xl mx-auto px-4 py-6 space-y-8">
      <div>
        <NuxtLink
          to="/admin?tab=concessionari"
          class="text-sm font-medium text-[#90c149] hover:underline"
        >
          ← Torna ai concessionari
        </NuxtLink>
        <h1 class="text-2xl font-semibold text-gray-900 mt-3">Concessionario</h1>
        <p v-if="concessionario" class="text-gray-600 mt-1">{{ concessionario.nome }} — {{ concessionario.email }}</p>
      </div>

      <div v-if="!authToken" class="text-center py-12 text-gray-500">
        Caricamento sessione...
      </div>

      <template v-else>
        <p v-if="pageError" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {{ pageError }}
        </p>

        <template v-if="concessionario">
          <div class="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800">
            <span class="font-medium text-gray-900">Tipo commerciale</span>
            (derivato dalle marche con vendita attiva):
            <span class="text-[#90c149] font-medium">{{ labelTipoConcessionarioDerivato(concessionario.tipo_concessionario) }}</span>
          </div>

          <AdminConcessionarioAccountFatturazioneForm
            :token="authToken"
            :concessionario-id="concId"
            @saved="onAccountSaved"
          />

          <AdminConcessionarioSediPanel
            ref="sediPanelRef"
            :token="authToken"
            :concessionario-id="concId"
            @saved="onSediPanelSaved"
          />

          <section class="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4">
            <h2 class="text-lg font-semibold text-gray-900">Sedi e tipologia servizio</h2>
            <p class="text-sm text-gray-600">
              Per ogni sede indica se offre <strong>vendita</strong> e/o <strong>assistenza</strong>. L’elenco marche sotto vale per tutte le sedi; la select «Anteprima» serve solo ai tab Vendita/Assistenza nel form.
            </p>
            <p v-if="sedi.length === 0" class="text-sm text-amber-800">Nessuna sede ancora registrata. Aggiungine una in «Sedi operative» sopra.</p>
            <ul v-else class="divide-y divide-gray-100 border border-gray-100 rounded-lg">
              <li
                v-for="s in sedi"
                :key="s.id"
                class="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div>
                  <p class="font-medium text-gray-900">
                    {{ s.nome || s.citta || 'Sede' }}
                    <span v-if="s.legacy_concessionario_id === concId" class="text-xs font-normal text-[#90c149]">(principale)</span>
                  </p>
                  <p class="text-sm text-gray-600">{{ formatIndirizzoSede(s) }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-4 shrink-0">
                  <label class="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                      :disabled="sedeSavingId === s.id"
                      :checked="s.offre_vendita !== false"
                      @change="onSedeVendita(s, $event.target.checked)"
                    >
                    Vendita
                  </label>
                  <label class="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                      :disabled="sedeSavingId === s.id"
                      :checked="s.offre_assistenza !== false"
                      @change="onSedeAssistenza(s, $event.target.checked)"
                    >
                    Assistenza
                  </label>
                  <span v-if="sedeSavingId === s.id" class="text-xs text-gray-500">Salvataggio…</span>
                </div>
              </li>
            </ul>
          </section>

          <section class="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4">
            <h2 class="text-lg font-semibold text-gray-900">Marche e qualifiche</h2>
            <p class="text-sm text-gray-600">
              Un solo elenco per l’organizzazione. Scegli una sede per l’<strong>anteprima</strong> dei tab Vendita/Assistenza nel form sotto. Salvando le marche si aggiorna anche il tipo commerciale in alto.
            </p>
            <div v-if="sedi.length > 1" class="flex flex-wrap items-center gap-2">
              <label class="text-sm font-medium text-gray-700">Anteprima sede</label>
              <select v-model="selectedSedeId" class="rounded-md border border-gray-300 px-3 py-2 text-sm min-w-[220px]">
                <option v-for="s in sedi" :key="s.id" :value="s.id">{{ sedeLabel(s) }}</option>
              </select>
            </div>
            <p v-else-if="sedi.length === 1" class="text-sm text-gray-600">Anteprima: {{ sedeLabel(sedi[0]) }}</p>

            <AdminConcessionarioMarcheRighe
              v-model="marcheRighe"
              :marche-list="marcheList"
              :sede-offre-vendita="previewOffreVendita"
              :sede-offre-assistenza="previewOffreAssistenza"
            />

            <div class="flex justify-end pt-2">
              <button
                type="button"
                class="px-5 py-2.5 bg-[#90c149] text-white rounded-md text-sm font-medium hover:bg-[#7ba83a] disabled:opacity-50"
                :disabled="marcheSaving || !concId"
                @click="saveMarche"
              >
                {{ marcheSaving ? 'Salvataggio…' : 'Salva marche' }}
              </button>
            </div>
          </section>
        </template>
      </template>
    </main>
  </div>
</template>

<script setup>
import { labelTipoConcessionarioDerivato } from '~/utils/deriveTipoConcessionarioFromConfig'
import {
  marcheConfigPayloadFromRighe,
  marcheRigheFromConfigArray,
  marcheRigheFromLegacyListe,
  validateMarcheRigheUi
} from '~/utils/marcheConfigUi'

definePageMeta({ middleware: ['admin-superadmin'] })

const route = useRoute()
const supabase = useSupabaseClient()
const concId = computed(() => String(route.params.id || ''))

const authToken = ref(null)
const pageError = ref('')
const concessionario = ref(null)
const sedi = ref([])
const marcheList = ref([])
const selectedSedeId = ref('')
const marcheRighe = ref([])
const sedeSavingId = ref(null)
const marcheSaving = ref(false)
const sediPanelRef = ref(null)

function authHeaders () {
  return authToken.value ? { Authorization: `Bearer ${authToken.value}` } : {}
}

const selectedSede = computed(() => sedi.value.find((x) => x.id === selectedSedeId.value))

const previewOffreVendita = computed(() => {
  if (sedi.value.length === 0) return true
  const s = selectedSede.value
  if (!s) return true
  return s.offre_vendita !== false
})

const previewOffreAssistenza = computed(() => {
  if (sedi.value.length === 0) return true
  const s = selectedSede.value
  if (!s) return true
  return s.offre_assistenza !== false
})

function sedeLabel (s) {
  if (!s) return ''
  const p = s.legacy_concessionario_id === concId.value ? ' (principale)' : ''
  return `${s.nome || s.citta || 'Sede'}${p}`
}

function formatIndirizzoSede (s) {
  const parts = [s.via, s.numero_civico, s.cap, s.citta, s.provincia].filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

function loadRigheFromConcessionario () {
  const c = concessionario.value
  if (!c) {
    marcheRighe.value = []
    return
  }
  const raw = c.marche_config
  if (Array.isArray(raw) && raw.length > 0) {
    marcheRighe.value = marcheRigheFromConfigArray(raw)
    return
  }
  marcheRighe.value = marcheRigheFromLegacyListe(c.marche_ufficiali, c.marche_selezionate)
}

async function loadMarcheList () {
  if (!authToken.value) return
  try {
    marcheList.value = await $fetch('/api/admin/marche', { headers: authHeaders() })
  } catch {
    marcheList.value = []
  }
}

async function loadConcessionario () {
  if (!concId.value || !authToken.value) return
  pageError.value = ''
  try {
    concessionario.value = await $fetch(`/api/admin/concessionario/${concId.value}`, { headers: authHeaders() })
    loadRigheFromConcessionario()
  } catch (e) {
    concessionario.value = null
    pageError.value = e?.data?.statusMessage || e?.data?.message || e?.message || 'Concessionario non trovato'
  }
}

async function loadSedi () {
  if (!concId.value || !authToken.value) return
  try {
    const r = await $fetch(`/api/admin/concessionario/${concId.value}/sedi`, { headers: authHeaders() })
    sedi.value = r.sedi || []
    if (sedi.value.length && !selectedSedeId.value) {
      selectedSedeId.value = sedi.value[0].id
    }
    if (sedi.value.length && selectedSedeId.value && !sedi.value.some((x) => x.id === selectedSedeId.value)) {
      selectedSedeId.value = sedi.value[0].id
    }
  } catch (e) {
    sedi.value = []
    pageError.value = pageError.value || (e?.data?.statusMessage || e?.message || 'Errore caricamento sedi')
  }
}

async function refreshAll () {
  await loadConcessionario()
  await loadSedi()
  await nextTick()
  sediPanelRef.value?.load?.()
}

async function onAccountSaved () {
  await loadConcessionario()
}

async function onSediPanelSaved () {
  await loadSedi()
}

async function onSedeVendita (s, checked) {
  const v = checked
  const a = s.offre_assistenza !== false
  if (!v && !a) {
    alert('Indica almeno vendita e/o assistenza per la sede.')
    return
  }
  sedeSavingId.value = s.id
  try {
    await $fetch(`/api/admin/concessionario/${concId.value}/sede/${s.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: { offre_vendita: v, offre_assistenza: a }
    })
    await refreshAll()
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Errore aggiornamento sede')
  } finally {
    sedeSavingId.value = null
  }
}

async function onSedeAssistenza (s, checked) {
  const a = checked
  const v = s.offre_vendita !== false
  if (!v && !a) {
    alert('Indica almeno vendita e/o assistenza per la sede.')
    return
  }
  sedeSavingId.value = s.id
  try {
    await $fetch(`/api/admin/concessionario/${concId.value}/sede/${s.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: { offre_vendita: v, offre_assistenza: a }
    })
    await refreshAll()
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Errore aggiornamento sede')
  } finally {
    sedeSavingId.value = null
  }
}

async function saveMarche () {
  if (!concId.value || !authToken.value) return
  const err = validateMarcheRigheUi(marcheRighe.value, true, true)
  if (err) {
    alert(err)
    return
  }
  const marche_config = marcheConfigPayloadFromRighe(marcheRighe.value, true, true)
  marcheSaving.value = true
  try {
    await $fetch(`/api/admin/concessionario/${concId.value}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: { marche_config }
    })
    await refreshAll()
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Errore salvataggio marche')
  } finally {
    marcheSaving.value = false
  }
}

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  authToken.value = session?.access_token ?? null
  supabase.auth.onAuthStateChange((_e, sess) => {
    authToken.value = sess?.access_token ?? null
  })
  if (!authToken.value) return
  await loadMarcheList()
  await refreshAll()
})

watch(concId, async () => {
  if (authToken.value) await refreshAll()
})
</script>
