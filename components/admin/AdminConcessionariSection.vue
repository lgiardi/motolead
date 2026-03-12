<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold text-gray-900">Concessionari</h2>
      <button
        type="button"
        class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
        @click="openForm()"
      >
        Aggiungi concessionario
      </button>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else class="bg-white rounded-lg shadow overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200 relative">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase w-40">Azioni</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nome</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Città</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Account</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="c in list" :key="c.id" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-right whitespace-nowrap w-40">
              <button type="button" class="text-[#90c149] hover:underline text-sm font-medium mr-2" @click="openForm(c)">Modifica</button>
              <button type="button" class="text-red-600 hover:underline text-sm font-medium" @click="confirmDelete(c)">Elimina</button>
            </td>
            <td class="px-4 py-2 text-sm text-gray-900">{{ c.nome }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.email }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.citta || '—' }}</td>
            <td class="px-4 py-2">
              <span :class="c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'" class="px-2 py-0.5 rounded text-xs">{{ c.status }}</span>
            </td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ c.user_id ? 'Sì' : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div class="p-4 border-b border-gray-200 shrink-0">
          <h3 class="text-lg font-semibold">{{ editing ? 'Modifica concessionario' : 'Nuovo concessionario' }}</h3>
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
              <label class="block text-sm font-medium text-gray-700">Ragione sociale</label>
              <input v-model="form.ragione_sociale" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Ragione sociale / P.IVA" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Tipo concessionario</label>
              <input v-model="form.tipo_concessionario" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="ufficiale, multimarca..." />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Status</label>
              <select v-model="form.status" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="pending">Pending</option>
                <option value="active">Active</option>
              </select>
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Contatti</div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Telefono</label>
              <input v-model="form.telefono" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Indirizzo</div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Via / Indirizzo</label>
              <input v-model="form.via" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Via, numero civico" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">CAP</label>
              <input v-model="form.cap" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="CAP" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Città</label>
              <input v-model="form.citta" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Provincia</label>
              <input v-model="form.provincia" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Sigla provincia" />
            </div>
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Marche ufficiali</div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Marchi (uno per riga)</label>
              <textarea v-model="form.marche_ufficiali_text" rows="3" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Honda&#10;Yamaha&#10;Ducati"></textarea>
              <p class="mt-1 text-xs text-gray-500">Marchi per cui il concessionario è ufficiale.</p>
            </div>
            <div v-if="editing && editing.user_id" class="rounded bg-gray-50 p-3 text-sm text-gray-700">
              <strong>Account collegato:</strong> Sì (accesso login attivo). Per rimuovere l’account usa «Elimina» con l’opzione sotto.
            </div>
            <div v-else-if="editing" class="rounded bg-gray-50 p-3 text-sm text-gray-500">
              Nessun account di accesso collegato (user_id assente).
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
const props = defineProps({ token: { type: String, default: '' } })
const list = ref([])
const loading = ref(true)
const showModal = ref(false)
const editing = ref(null)
const toDelete = ref(null)
const deleteAlsoAccount = ref(false)
const form = ref({ nome: '', email: '', citta: '', provincia: '', telefono: '', ragione_sociale: '', status: 'pending' })

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function load() {
  if (!props.token) return
  loading.value = true
  try {
    list.value = await $fetch('/api/admin/concessionari', { headers: headers() })
  } catch (e) {
    console.error(e)
    list.value = []
  } finally {
    loading.value = false
  }
}

function openForm(item = null) {
  editing.value = item
  form.value = item
    ? { nome: item.nome, email: item.email, citta: item.citta || '', provincia: item.provincia || '', telefono: item.telefono || '', ragione_sociale: item.ragione_sociale || '', status: item.status || 'pending' }
    : { nome: '', email: '', citta: '', provincia: '', telefono: '', ragione_sociale: '', status: 'pending' }
  showModal.value = true
}

async function save() {
  if (!props.token) return
  try {
    const body = { ...form.value }
    if (editing.value) {
      await $fetch(`/api/admin/concessionario/${editing.value.id}`, { method: 'PUT', headers: headers(), body })
    } else {
      await $fetch('/api/admin/concessionario', { method: 'POST', headers: headers(), body })
    }
    showModal.value = false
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

watch(() => props.token, (t) => { if (t) load() }, { immediate: true })
</script>
