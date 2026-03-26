<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Inclusi nel prezzo</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca per label o chiave..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-48 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openForm()"
        >
          Aggiungi voce
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else-if="loadError" class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm">
      Errore nel caricamento: {{ loadError }}
    </div>
    <div v-else-if="list.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessuna voce in elenco. Usa <strong>Aggiungi voce</strong> per inserirne una.
      <p class="mt-2 text-xs text-gray-400">Schema su Supabase; copia SQL in archivio: delete/server/utils/inclusi_nel_prezzo.sql</p>
    </div>
    <div v-else-if="listFiltered.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessun risultato per «{{ searchQuery }}».
    </div>
    <div v-else class="bg-white rounded-lg shadow overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Chiave</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Label</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ordine</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Attivo</th>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="item in listFiltered" :key="item.id" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-sm font-mono text-gray-700">{{ item.chiave }}</td>
            <td class="px-4 py-2 text-sm text-gray-900">{{ item.label }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ item.ordine ?? 0 }}</td>
            <td class="px-4 py-2">
              <span
                class="inline-flex px-2 py-0.5 rounded text-xs font-medium"
                :class="item.attivo !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'"
              >
                {{ item.attivo !== false ? 'Sì' : 'No' }}
              </span>
            </td>
            <td class="px-4 py-2 text-right">
              <button type="button" class="text-[#90c149] hover:underline text-sm mr-2" @click="openForm(item)">Modifica</button>
              <button type="button" class="text-red-600 hover:underline text-sm" @click="confirmDelete(item)">Elimina</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modale form -->
    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4">{{ editing ? 'Modifica voce' : 'Nuova voce' }}</h3>
        <form @submit.prevent="save">
          <div class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-gray-700">Chiave (camelCase) *</label>
              <input
                v-model="form.chiave"
                type="text"
                required
                :readonly="!!editing"
                class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="es. cascoIncluso"
              />
              <p v-if="!editing" class="mt-1 text-xs text-gray-500">Es: bollaInclusa, messaSuStrada. Non modificabile dopo la creazione.</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Label (testo visibile) *</label>
              <input v-model="form.label" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="es. Casco incluso" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Ordine</label>
              <input v-model.number="form.ordine" type="number" min="0" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="flex items-center">
                <input v-model="form.attivo" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]" />
                <span class="ml-2 text-sm text-gray-700">Attivo (visibile nei form e nella scheda)</span>
              </label>
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <button type="button" class="px-4 py-2 border border-gray-300 rounded-md text-sm" @click="showModal = false">Annulla</button>
            <button type="submit" class="px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium">Salva</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Conferma elimina -->
    <div v-if="toDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="toDelete = null">
      <div class="bg-white rounded-lg shadow-xl max-w-sm w-full p-6">
        <p class="text-gray-700">Eliminare la voce <strong>{{ toDelete.label }}</strong> ({{ toDelete.chiave }})?</p>
        <p class="text-sm text-amber-600 mt-2">I dealer che l'avevano selezionata non la vedranno più.</p>
        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="px-4 py-2 border rounded-md text-sm" @click="toDelete = null">Annulla</button>
          <button type="button" class="px-4 py-2 bg-red-600 text-white rounded-md text-sm" @click="doDelete">Elimina</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({ token: { type: String, default: '' } })
const list = ref([])
const searchQuery = ref('')
const loading = ref(true)
const loadError = ref('')
const showModal = ref(false)
const listFiltered = computed(() => {
  const q = (searchQuery.value || '').trim().toLowerCase()
  if (!q) return list.value
  return list.value.filter(item => {
    const chiave = (item.chiave || '').toLowerCase()
    const label = (item.label || '').toLowerCase()
    return chiave.includes(q) || label.includes(q)
  })
})
const editing = ref(null)
const toDelete = ref(null)
const form = ref({ chiave: '', label: '', ordine: 0, attivo: true })

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function load() {
  if (!props.token) return
  loading.value = true
  loadError.value = ''
  try {
    list.value = await $fetch('/api/admin/inclusi-nel-prezzo', { headers: headers() })
    if (!Array.isArray(list.value)) list.value = []
  } catch (e) {
    console.error(e)
    list.value = []
    const msg = e?.data?.statusMessage || e?.data?.message || e?.message || e?.statusMessage
    loadError.value = msg ? String(msg) : 'Errore di rete o autorizzazione'
  } finally {
    loading.value = false
  }
}

function openForm(item = null) {
  editing.value = item
  form.value = item
    ? { chiave: item.chiave || '', label: item.label || '', ordine: item.ordine ?? 0, attivo: item.attivo !== false }
    : { chiave: '', label: '', ordine: 0, attivo: true }
  showModal.value = true
}

async function save() {
  if (!props.token) return
  const chiaveVal = (form.value.chiave || '').toString().trim()
  const labelVal = (form.value.label || '').toString().trim()
  if (!chiaveVal || !labelVal) {
    alert('Chiave e label obbligatori')
    return
  }
  try {
    if (editing.value) {
      await $fetch(`/api/admin/inclusi-nel-prezzo/${editing.value.id}`, {
        method: 'PUT',
        headers: headers(),
        body: { chiave: chiaveVal, label: labelVal, ordine: form.value.ordine, attivo: form.value.attivo }
      })
    } else {
      await $fetch('/api/admin/inclusi-nel-prezzo', {
        method: 'POST',
        headers: headers(),
        body: { chiave: chiaveVal, label: labelVal, ordine: form.value.ordine, attivo: form.value.attivo }
      })
    }
    showModal.value = false
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.statusMessage || e?.message || 'Errore salvataggio')
  }
}

function confirmDelete(item) {
  toDelete.value = item
}

async function doDelete() {
  if (!props.token || !toDelete.value) return
  try {
    await $fetch(`/api/admin/inclusi-nel-prezzo/${toDelete.value.id}`, { method: 'DELETE', headers: headers() })
    toDelete.value = null
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.statusMessage || e?.message || 'Errore eliminazione')
  }
}

watch(() => props.token, (t) => { if (t) load() }, { immediate: true })
</script>
