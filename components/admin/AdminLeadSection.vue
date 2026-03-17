<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Lead</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca cliente, email, concessionario..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-56 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openForm()"
        >
          Inserisci lead
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else class="bg-white rounded-lg shadow overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Assegnato a</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data</th>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Assegna</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="l in listFiltered" :key="l.id" class="hover:bg-gray-50">
            <td class="px-4 py-2 text-sm text-gray-900">{{ l.nome_cliente }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ l.email_cliente }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ l.tipo_richiesta || '—' }}</td>
            <td class="px-4 py-2">
              <span class="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-800">{{ l.status || '—' }}</span>
            </td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ l.concessionario_nome || '—' }}</td>
            <td class="px-4 py-2 text-sm text-gray-500">{{ formatDate(l.created_at) }}</td>
            <td class="px-4 py-2 text-right">
              <select
                :value="l.concessionario_id || ''"
                class="text-sm border border-gray-300 rounded px-2 py-1 max-w-[180px]"
                @change="assignLead(l, $event.target.value)"
              >
                <option value="">— Nessuno —</option>
                <option v-for="c in concessionari" :key="c.id" :value="c.id">{{ c.nome }}</option>
              </select>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="total > 0" class="px-4 py-2 text-sm text-gray-500">Mostrati {{ listFiltered.length }} di {{ total }}</p>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h3 class="text-lg font-semibold mb-4">Nuovo lead</h3>
        <form @submit.prevent="save">
          <div class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-gray-700">Nome cliente *</label>
              <input v-model="form.nome_cliente" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Email cliente *</label>
              <input v-model="form.email_cliente" type="email" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Telefono</label>
              <input v-model="form.telefono_cliente" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Messaggio</label>
              <textarea v-model="form.messaggio" rows="2" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"></textarea>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Tipo richiesta</label>
              <select v-model="form.tipo_richiesta" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="moto_nuova">Moto nuova</option>
                <option value="moto_usata">Moto usata</option>
                <option value="servizio">Servizio</option>
                <option value="informazioni">Informazioni</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Assegna a concessionario</label>
              <select v-model="form.concessionario_id" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="">— Nessuno —</option>
                <option v-for="c in concessionari" :key="c.id" :value="c.id">{{ c.nome }}</option>
              </select>
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <button type="button" class="px-4 py-2 border border-gray-300 rounded-md text-sm" @click="showModal = false">Annulla</button>
            <button type="submit" class="px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium">Salva</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({ token: { type: String, default: '' } })
const list = ref([])
const searchQuery = ref('')
const total = ref(0)
const loading = ref(true)
const showModal = ref(false)
const concessionari = ref([])
const form = ref({ nome_cliente: '', email_cliente: '', telefono_cliente: '', messaggio: '', tipo_richiesta: 'moto_nuova', concessionario_id: '' })
const listFiltered = computed(() => {
  const q = (searchQuery.value || '').trim().toLowerCase()
  if (!q) return list.value
  return list.value.filter(l => {
    const nome = (l.nome_cliente || '').toLowerCase()
    const email = (l.email_cliente || '').toLowerCase()
    const conc = (l.concessionario_nome || '').toLowerCase()
    const tipo = (l.tipo_richiesta || '').toLowerCase()
    const status = (l.status || '').toLowerCase()
    return nome.includes(q) || email.includes(q) || conc.includes(q) || tipo.includes(q) || status.includes(q)
  })
})

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

function formatDate(v) {
  if (!v) return '—'
  const d = new Date(v)
  return d.toLocaleDateString('it-IT') + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
}

async function loadConcessionari() {
  if (!props.token) return
  try {
    concessionari.value = await $fetch('/api/admin/concessionari', { headers: headers() })
  } catch (e) {
    concessionari.value = []
  }
}

async function load() {
  if (!props.token) return
  loading.value = true
  try {
    const res = await $fetch('/api/admin/leads?limit=100', { headers: headers() })
    list.value = res.data || []
    total.value = res.total ?? list.value.length
  } catch (e) {
    console.error(e)
    list.value = []
  } finally {
    loading.value = false
  }
}

function openForm() {
  form.value = { nome_cliente: '', email_cliente: '', telefono_cliente: '', messaggio: '', tipo_richiesta: 'moto_nuova', concessionario_id: '' }
  showModal.value = true
}

async function save() {
  if (!props.token) return
  try {
    const body = { ...form.value }
    if (!body.concessionario_id) body.concessionario_id = null
    await $fetch('/api/admin/lead', { method: 'POST', headers: headers(), body })
    showModal.value = false
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore salvataggio')
  }
}

async function assignLead(lead, concessionarioId) {
  if (!props.token) return
  try {
    await $fetch(`/api/admin/lead/${lead.id}`, {
      method: 'PUT',
      headers: headers(),
      body: { concessionario_id: concessionarioId || null }
    })
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore assegnazione')
  }
}

watch(() => props.token, async (t) => {
  if (t) {
    await loadConcessionari()
    await load()
  }
}, { immediate: true })
</script>
