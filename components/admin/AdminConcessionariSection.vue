<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Concessionari</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca nome, email, città..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-56 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openCreateForm()"
        >
          Aggiungi concessionario
        </button>
      </div>
    </div>
    <div v-if="listLoadError" class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      {{ listLoadError }}
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else-if="listFiltered.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      {{ list.length === 0 ? 'Nessun concessionario.' : `Nessun risultato per «${searchQuery}».` }}
    </div>
    <div v-else class="bg-white rounded-lg shadow overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200 relative">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase min-w-[140px]">Azioni</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Città</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Account</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Password</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="c in listFiltered" :key="c.id" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-right text-sm whitespace-normal">
              <button type="button" class="text-[#90c149] hover:underline font-medium mr-2" @click="openGestisci(c)">Gestisci</button>
              <button type="button" class="text-red-600 hover:underline font-medium" @click="confirmDelete(c)">Elimina</button>
            </td>
            <td class="px-4 py-2 text-sm text-gray-900">{{ c.nome }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.email }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.citta || '—' }}</td>
            <td class="px-4 py-2">
              <span :class="c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" class="px-2 py-0.5 rounded text-xs">{{ c.status }}</span>
            </td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.user_id ? 'Sì' : '—' }}</td>
            <td class="px-4 py-2 text-sm font-mono text-gray-600 max-w-[140px] truncate" :title="passwordsByConcessionarioId[c.id] || ''">{{ passwordsByConcessionarioId[c.id] || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showCreateModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showCreateModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div class="p-4 border-b border-gray-200 shrink-0">
          <h3 class="text-lg font-semibold">Nuovo concessionario</h3>
        </div>
        <form class="flex flex-col min-h-0" @submit.prevent="save">
          <div class="p-4 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3">
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1">Anagrafica</div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Nome *</label>
              <input v-model="form.nome" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Nome espositivo" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Email *</label>
              <input v-model="form.email" type="email" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Password (opzionale)</label>
              <input v-model="form.password" type="password" autocomplete="new-password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Lascia vuoto per generare automaticamente" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Ragione sociale</label>
              <input v-model="form.ragione_sociale" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Ragione sociale / P.IVA" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Status</label>
              <select v-model="form.status" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="pending">Pending</option>
                <option value="active">Active</option>
              </select>
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Dati fiscali / fatturazione</div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Partita IVA</label>
              <input v-model="form.partita_iva" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="11 cifre" autocomplete="off" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Codice REA</label>
              <input v-model="form.codice_rea" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="CCIAA" autocomplete="off" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Codice SDI</label>
              <input v-model="form.codice_sdi" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="7 caratteri (o PEC)" autocomplete="off" />
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Contatti</div>
            <div class="flex gap-2 items-end">
              <div class="w-28 shrink-0">
                <label class="block text-sm font-medium text-gray-700">Prefisso</label>
                <select v-model="form.prefisso_telefono" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                  <option value="">—</option>
                  <option v-for="p in prefissiItaliani" :key="p" :value="p">{{ p }}</option>
                </select>
              </div>
              <div class="flex-1">
                <label class="block text-sm font-medium text-gray-700">Telefono</label>
                <input v-model="form.telefono" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Numero" />
              </div>
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Indirizzo</div>
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-gray-700">Via / Indirizzo</label>
              <input v-model="form.via" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Via" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">N. civico</label>
              <input v-model="form.numero_civico" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="N. civico" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">CAP</label>
              <input v-model="form.cap" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="CAP" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Regione</label>
              <select v-model="form.regione" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="">— Seleziona regione —</option>
                <option v-for="r in regioniItaliane" :key="r" :value="r">{{ r }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Provincia</label>
              <select v-model="form.provincia" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" :disabled="!form.regione">
                <option value="">— {{ form.regione ? 'Seleziona provincia' : 'Seleziona prima la regione' }} —</option>
                <option v-for="p in provincePerRegione" :key="p.sigla" :value="p.sigla">{{ p.sigla }} – {{ p.nome }}</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Comune</label>
              <input v-model="form.citta" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Comune" />
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Sede principale (indirizzo sopra)</div>
            <div class="md:col-span-2 lg:col-span-3 rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-3">
              <p class="text-sm text-gray-800">
                <strong>Cosa offre questo punto</strong> sull’indirizzo indicato? Puoi selezionare <strong>solo vendita</strong>, <strong>solo assistenza</strong> oppure <strong>entrambe</strong>.
              </p>
              <div class="flex flex-wrap gap-6">
                <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
                  <input v-model="form.offre_vendita" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]">
                  Vendita moto / showroom
                </label>
                <label class="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-800">
                  <input v-model="form.offre_assistenza" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]">
                  Assistenza / officina
                </label>
              </div>
              <p class="text-xs text-gray-600">I dati sono salvati sulla sede collegata al concessionario (tabella <code class="bg-white px-1 rounded">concessionario_sedi</code>). Seleziona almeno un’attività.</p>
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Marche e qualifica</div>
            <p class="md:col-span-2 lg:col-span-3 text-xs text-gray-600">Il tipo commerciale (ufficiale / selezionati / multimarca) viene impostato automaticamente in base alle qualifiche di vendita delle marche.</p>
            <AdminConcessionarioMarcheRighe
              v-model="marcheRighe"
              :marche-list="marcheList"
              :sede-offre-vendita="form.offre_vendita !== false"
              :sede-offre-assistenza="form.offre_assistenza !== false"
            />
            <div v-if="createdPassword" class="md:col-span-2 lg:col-span-3 rounded-lg bg-green-50 border border-green-200 p-4">
              <p class="text-sm font-medium text-green-800">Concessionario creato. Nessuna email inviata.</p>
              <p class="text-sm text-green-700 mt-1">Password account (copia e conserva):</p>
              <p class="mt-2 p-3 bg-white rounded border border-green-200 font-mono text-sm break-all select-all">{{ createdPassword }}</p>
              <button type="button" class="mt-3 px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium" @click="closeFormAfterCreate()">Chiudi</button>
            </div>
          </div>
          <div v-if="!createdPassword" class="mt-6 flex justify-end gap-2">
            <button type="button" class="px-4 py-2 border border-gray-300 rounded-md text-sm" @click="showCreateModal = false">Annulla</button>
            <button type="submit" class="px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium">Crea</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="toDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="toDelete = null">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <p class="text-gray-700">Eliminare il concessionario <strong>{{ toDelete.nome }}</strong>?</p>
        <label v-if="toDelete.user_id" class="mt-4 flex items-start gap-2 cursor-pointer">
          <input v-model="deleteAlsoAccount" type="checkbox" class="mt-1 rounded border-gray-300">
          <span class="text-sm text-gray-700">Elimina anche l’account di accesso collegato (non potrà più fare login con questa email).</span>
        </label>
        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="px-4 py-2 border rounded-md text-sm" @click="toDelete = null">Annulla</button>
          <button type="button" class="px-4 py-2 bg-red-600 text-white rounded-md text-sm" @click="doDelete">Elimina</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { prefissoPerProvincia, prefissiItaliani, provinceItaliane, regioniItaliane } from '~/utils/italiaGeo'
import { marcheConfigPayloadFromRighe, validateMarcheRigheUi } from '~/utils/marcheConfigUi'

const props = defineProps({ token: { type: String, default: '' } })
const supabase = useSupabaseClient()
const list = ref([])
const listLoadError = ref('')
const searchQuery = ref('')
const loading = ref(true)
const showCreateModal = ref(false)
const listFiltered = computed(() => {
  const q = (searchQuery.value || '').trim().toLowerCase()
  if (!q) return list.value
  return list.value.filter(c => {
    const nome = (c.nome || '').toLowerCase()
    const email = (c.email || '').toLowerCase()
    const citta = (c.citta || '').toLowerCase()
    const regione = (c.regione || '').toLowerCase()
    return nome.includes(q) || email.includes(q) || citta.includes(q) || regione.includes(q)
  })
})
const toDelete = ref(null)
const deleteAlsoAccount = ref(false)
const passwordsByConcessionarioId = ref({})
const form = ref({
  nome: '', email: '', password: '', citta: '', provincia: '', telefono: '', prefisso_telefono: '',
  ragione_sociale: '', status: 'pending', via: '', cap: '',
  numero_civico: '', regione: '', partita_iva: '', codice_rea: '', codice_sdi: '',
  offre_vendita: true,
  offre_assistenza: true
})
const marcheRighe = ref([])

const marcheList = ref([])

const provincePerRegione = computed(() => {
  const reg = form.value.regione
  if (!reg) return []
  return provinceItaliane.filter(p => p.regione === reg)
})

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function loadMarche() {
  if (!props.token) return
  try {
    marcheList.value = await $fetch('/api/admin/marche', { headers: headers() })
  } catch (e) {
    console.error(e)
    marcheList.value = []
  }
}

async function load() {
  if (!props.token) return
  loading.value = true
  listLoadError.value = ''
  try {
    list.value = await $fetch('/api/admin/concessionari', { headers: headers() })
  } catch (e) {
    console.error(e)
    list.value = []
    listLoadError.value =
      e?.data?.statusMessage || e?.data?.message || e?.message || 'Impossibile caricare l’elenco concessionari.'
  } finally {
    loading.value = false
  }
}

function openGestisci (c) {
  navigateTo(`/admin/concessionario/${c.id}`)
}

async function openCreateForm () {
  if (marcheList.value.length === 0) loadMarche()
  form.value = {
    nome: '', email: '', password: '', citta: '', provincia: '', telefono: '', prefisso_telefono: '',
    ragione_sociale: '', status: 'pending', via: '', cap: '',
    numero_civico: '', regione: '', partita_iva: '', codice_rea: '', codice_sdi: '',
    offre_vendita: true,
    offre_assistenza: true
  }
  marcheRighe.value = []
  showCreateModal.value = true
}

const createdPassword = ref(null)

function closeFormAfterCreate() {
  createdPassword.value = null
  showCreateModal.value = false
}

async function save() {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? props.token
  if (!token) {
    alert('Sessione scaduta. Effettua di nuovo l\'accesso.')
    return
  }
  const authHeaders = { Authorization: `Bearer ${token}` }
  if (!form.value.offre_vendita && !form.value.offre_assistenza) {
    alert('Indica almeno un’attività per la sede: vendita e/o assistenza.')
    return
  }
  const marcheErr = validateMarcheRigheUi(marcheRighe.value, true, true)
  if (marcheErr) {
    alert(marcheErr)
    return
  }
  const marche_config = marcheConfigPayloadFromRighe(marcheRighe.value, true, true)
  try {
    const { ...rest } = form.value
    const flagsSede = {
      offre_vendita: form.value.offre_vendita === true,
      offre_assistenza: form.value.offre_assistenza === true
    }
    const body = { ...rest, marche_config, ruoli_per_marca: {}, fonti_marca_sito: {}, ...flagsSede }
    const res = await $fetch('/api/admin/concessionario', { method: 'POST', headers: authHeaders, body })
    const pwd = res?.generatedPassword ?? body.password ?? null
    createdPassword.value = pwd
    if (pwd && res?.id) passwordsByConcessionarioId.value[res.id] = pwd
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore salvataggio')
  }
}

function confirmDelete(item) {
  toDelete.value = item
  deleteAlsoAccount.value = false
}

async function doDelete() {
  if (!props.token || !toDelete.value) return
  try {
    await $fetch(`/api/admin/concessionario/${toDelete.value.id}`, {
      method: 'DELETE',
      headers: headers(),
      body: { deleteAccount: deleteAlsoAccount.value }
    })
    toDelete.value = null
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore eliminazione')
  }
}

watch(() => form.value.regione, () => {
  const reg = form.value.regione
  const ok = provinceItaliane.some(p => p.regione === reg && p.sigla === form.value.provincia)
  if (!ok) form.value.provincia = ''
})
watch(() => form.value.provincia, (sigla) => {
  if (sigla && prefissoPerProvincia[sigla]) {
    form.value.prefisso_telefono = prefissoPerProvincia[sigla]
  }
})
watch(() => props.token, (t) => {
  if (t) {
    load()
    loadMarche()
  }
}, { immediate: true })
</script>
