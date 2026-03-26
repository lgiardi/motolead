<template>
  <div class="min-h-screen flex flex-col bg-gray-50">
    <DealerHeader />
    <main class="flex-1 max-w-lg mx-auto w-full px-4 py-10">
      <h1 class="text-2xl font-bold text-gray-900 text-center">Dati della sede</h1>
      <p class="text-sm text-gray-600 text-center mt-2 mb-8">
        Indica il punto vendita da cui operi. Potrai aggiungere altre sedi in seguito dal pannello.
      </p>

      <form class="space-y-4 bg-white rounded-lg shadow p-6" @submit.prevent="submit">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nome sede / punto vendita</label>
          <input v-model="form.nome" type="text" required class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" placeholder="es. Concessionaria Rossi — Milano" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Via</label>
          <input v-model="form.via" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">CAP</label>
            <input v-model="form.cap" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Civico</label>
            <input v-model="form.numero_civico" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Città *</label>
          <input v-model="form.citta" type="text" required class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Provincia (sigla) *</label>
          <input v-model="form.provincia" type="text" required maxlength="3" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" placeholder="MI" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Regione</label>
          <input v-model="form.regione" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Prefisso tel.</label>
            <input v-model="form.prefisso_telefono" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" placeholder="+39" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Telefono</label>
            <input v-model="form.telefono" type="text" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]" />
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Tipo punto vendita</label>
          <select v-model="form.tipo_concessionario" class="w-full px-3 py-2 border rounded-md border-gray-300 focus:ring-[#90c149] focus:border-[#90c149]">
            <option :value="null">—</option>
            <option value="ufficiale">Ufficiale</option>
            <option value="multimarca">Multimarca</option>
            <option value="selezionato">Selezionato</option>
          </select>
        </div>

        <p v-if="err" class="text-sm text-red-600">{{ err }}</p>
        <p v-if="ok" class="text-sm text-green-600">{{ ok }}</p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 rounded-md text-white font-medium bg-[#90c149] hover:bg-[#7aa83f] disabled:opacity-50"
        >
          {{ loading ? 'Salvataggio…' : 'Salva e continua' }}
        </button>
      </form>
    </main>
  </div>
</template>

<script setup>
definePageMeta({
  middleware: 'dealer',
  layout: false,
})

const supabase = useSupabaseClient()
const loading = ref(false)
const err = ref('')
const ok = ref('')

const form = ref({
  nome: '',
  via: '',
  cap: '',
  citta: '',
  provincia: '',
  regione: '',
  numero_civico: '',
  telefono: '',
  prefisso_telefono: '',
  tipo_concessionario: null,
})

async function ensureOrg() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return
  await $fetch('/api/dealer/register-org', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` },
  })
}

onMounted(async () => {
  await ensureOrg()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user?.id) return
  const { data: conc } = await supabase
    .from('concessionari')
    .select('id')
    .eq('user_id', session.user.id)
    .maybeSingle()
  if (conc?.id) {
    await navigateTo('/dealer/dashboard')
  }
})

async function submit() {
  err.value = ''
  ok.value = ''
  loading.value = true
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token) {
      err.value = 'Sessione scaduta. Accedi di nuovo.'
      await navigateTo('/auth/login?redirect=/dealer/completa-sede')
      return
    }
    await $fetch('/api/dealer/prima-sede', {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: { ...form.value },
    })
    ok.value = 'Profilo salvato. Reindirizzamento…'
    await navigateTo('/dealer/dashboard')
  } catch (e) {
    err.value = e?.data?.statusMessage || e?.message || 'Errore nel salvataggio'
  } finally {
    loading.value = false
  }
}
</script>
