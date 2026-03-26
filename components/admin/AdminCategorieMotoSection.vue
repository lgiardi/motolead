<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Tipologie moto (categorie)</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca per nome o slug..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-48 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openForm()"
        >
          Aggiungi tipologia
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else-if="loadError" class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm">
      Errore nel caricamento: {{ loadError }}
    </div>
    <div v-else-if="list.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessuna tipologia in elenco. Usa <strong>Aggiungi tipologia</strong> per inserirne una.
      <p class="mt-2 text-xs text-gray-400">Schema su Supabase; copia SQL in archivio: delete/server/utils/categorie_moto.sql</p>
    </div>
    <div v-else-if="listFiltered.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessun risultato per «{{ searchQuery }}».
    </div>
    <div v-else class="bg-white rounded-lg shadow overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Slug URL</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ordine</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Attivo</th>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="item in listFiltered" :key="item.id" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-sm text-gray-900">{{ item.nome }}</td>
            <td class="px-4 py-2 text-sm font-mono text-gray-700">{{ item.slug }}</td>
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

    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4">{{ editing ? 'Modifica tipologia' : 'Nuova tipologia' }}</h3>
        <form @submit.prevent="save">
          <div class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-gray-700">Nome (valore in catalogo moto) *</label>
              <input
                v-model="form.nome"
                type="text"
                required
                class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="es. Naked"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Slug URL</label>
              <input
                v-model="form.slug"
                type="text"
                class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                placeholder="Lasciare vuoto per generare dal nome"
              />
              <p class="mt-1 text-xs text-gray-500">Usato negli URL /categoria/slug-moto. Se vuoto, viene derivato dal nome.</p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Ordine</label>
              <input v-model.number="form.ordine" type="number" min="0" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="flex items-center">
                <input v-model="form.attivo" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]" />
                <span class="ml-2 text-sm text-gray-700">Attiva (visibile nel sito e nei form)</span>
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

    <div v-if="toDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="toDelete = null">
      <div class="bg-white rounded-lg shadow-xl max-w-sm w-full p-6">
        <p class="text-gray-700">Eliminare la tipologia <strong>{{ toDelete.nome }}</strong> (slug {{ toDelete.slug }})?</p>
        <p class="text-sm text-amber-600 mt-2">Le moto che usano ancora questo nome in <code class="text-xs">categoria</code> restano invariate nel DB.</p>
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
    const nome = (item.nome || '').toLowerCase()
    const slug = (item.slug || '').toLowerCase()
    return nome.includes(q) || slug.includes(q)
  })
})
const editing = ref(null)
const toDelete = ref(null)
const form = ref({ nome: '', slug: '', ordine: 0, attivo: true })

function headers () {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function load () {
  if (!props.token) return
  loading.value = true
  loadError.value = ''
  try {
    list.value = await $fetch('/api/admin/categorie-moto', { headers: headers() })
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

function openForm (item = null) {
  editing.value = item
  form.value = item
    ? { nome: item.nome || '', slug: item.slug || '', ordine: item.ordine ?? 0, attivo: item.attivo !== false }
    : { nome: '', slug: '', ordine: 0, attivo: true }
  showModal.value = true
}

async function save () {
  if (!props.token) return
  const nomeVal = (form.value.nome || '').toString().trim()
  if (!nomeVal) {
    alert('Nome obbligatorio')
    return
  }
  const body = {
    nome: nomeVal,
    slug: (form.value.slug || '').toString().trim(),
    ordine: form.value.ordine,
    attivo: form.value.attivo
  }
  try {
    if (editing.value) {
      await $fetch(`/api/admin/categorie-moto/${editing.value.id}`, {
        method: 'PUT',
        headers: headers(),
        body
      })
    } else {
      await $fetch('/api/admin/categorie-moto', {
        method: 'POST',
        headers: headers(),
        body
      })
    }
    showModal.value = false
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.statusMessage || e?.message || 'Errore salvataggio')
  }
}

function confirmDelete (item) {
  toDelete.value = item
}

async function doDelete () {
  if (!props.token || !toDelete.value) return
  try {
    await $fetch(`/api/admin/categorie-moto/${toDelete.value.id}`, { method: 'DELETE', headers: headers() })
    toDelete.value = null
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.statusMessage || e?.message || 'Errore eliminazione')
  }
}

watch(() => props.token, (t) => { if (t) load() }, { immediate: true })
</script>
