<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Marche</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca marche..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-48 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openForm()"
        >
          Aggiungi marca
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else-if="loadError" class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm">
      Errore nel caricamento: {{ loadError }}
    </div>
    <div v-else-if="list.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessuna marca in elenco. Usa <strong>Aggiungi marca</strong> per inserirne una.
    </div>
    <div v-else-if="listFiltered.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      Nessun risultato per «{{ searchQuery }}».
    </div>
    <div v-else class="bg-white rounded-lg shadow overflow-hidden">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Marca</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Logo</th>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="m in listFiltered" :key="m.id || m.marca" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-sm text-gray-900">{{ m.marca || m.nome }}</td>
            <td class="px-4 py-2">
              <img v-if="m.logo_marca || m.logo_url" :src="m.logo_marca || m.logo_url" alt="" class="h-8 object-contain">
              <span v-else class="text-gray-400 text-sm">—</span>
            </td>
            <td class="px-4 py-2 text-right">
              <button type="button" class="text-[#90c149] hover:underline text-sm mr-2" @click="openForm(m)">Modifica</button>
              <button type="button" class="text-red-600 hover:underline text-sm" @click="confirmDelete(m)">Elimina</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modale form -->
    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4">{{ editing ? 'Modifica marca' : 'Nuova marca' }}</h3>
        <form @submit.prevent="save">
          <div class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-gray-700">Marca / Nome *</label>
              <input v-model="form.marca" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Logo URL</label>
              <input v-model="form.logo_marca" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://..." />
              <p v-if="form.logo_marca" class="mt-1 text-xs text-gray-500">Anteprima:</p>
              <img v-if="form.logo_marca" :src="form.logo_marca" alt="Logo" class="mt-1 h-12 object-contain border rounded">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Oppure carica file</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="mt-1 block w-full text-sm text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#90c149] file:text-white file:text-sm"
                :disabled="uploadingLogo"
                @change="onLogoFileChange"
              />
              <p v-if="uploadingLogo" class="mt-1 text-sm text-gray-600">Caricamento...</p>
              <p v-if="uploadLogoError" class="mt-1 text-sm text-red-600">{{ uploadLogoError }}</p>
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
        <p class="text-gray-700">Eliminare la marca <strong>{{ toDelete.marca || toDelete.nome }}</strong>?</p>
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
  return list.value.filter(m => {
    const nome = (m.marca || m.nome || '').toLowerCase()
    return nome.includes(q)
  })
})
const editing = ref(null)
const toDelete = ref(null)
const form = ref({ marca: '', logo_marca: '' })
const uploadingLogo = ref(false)
const uploadLogoError = ref('')

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function load() {
  if (!props.token) return
  loading.value = true
  loadError.value = ''
  try {
    list.value = await $fetch('/api/admin/marche', { headers: headers() })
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
  uploadLogoError.value = ''
  form.value = item
    ? { marca: item.marca || item.nome || '', logo_marca: item.logo_marca || item.logo_url || '' }
    : { marca: '', logo_marca: '' }
  showModal.value = true
}

async function onLogoFileChange(e) {
  const file = e.target?.files?.[0]
  if (!file || !props.token) return
  uploadingLogo.value = true
  uploadLogoError.value = ''
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res = await $fetch('/api/admin/upload?type=logo', { method: 'POST', body: fd, headers: headers() })
    if (res?.url) form.value.logo_marca = res.url
  } catch (err) {
    uploadLogoError.value = err?.data?.statusMessage || err?.message || 'Errore upload'
  } finally {
    uploadingLogo.value = false
    e.target.value = ''
  }
}

async function save() {
  if (!props.token) return
  try {
    if (editing.value) {
      const key = (editing.value.id ?? editing.value.marca)
      await $fetch(`/api/admin/marche/${encodeURIComponent(key)}`, { method: 'PUT', headers: headers(), body: { marca: form.value.marca, logo_marca: form.value.logo_marca || null } })
    } else {
      await $fetch('/api/admin/marche', { method: 'POST', headers: headers(), body: { marca: form.value.marca, logo_marca: form.value.logo_marca || null } })
    }
    showModal.value = false
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore salvataggio')
  }
}

function confirmDelete(item) {
  toDelete.value = item
}

async function doDelete() {
  if (!props.token || !toDelete.value) return
  try {
    const key = (toDelete.value.id ?? toDelete.value.marca)
    await $fetch(`/api/admin/marche/${encodeURIComponent(key)}`, { method: 'DELETE', headers: headers() })
    toDelete.value = null
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore eliminazione')
  }
}

watch(() => props.token, (t) => { if (t) load() }, { immediate: true })
</script>
