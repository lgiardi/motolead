<template>
  <section class="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4">
    <h2 class="text-lg font-semibold text-gray-900">Account e fatturazione</h2>
    <p v-if="loadError" class="text-sm text-red-700">{{ loadError }}</p>
    <form v-else class="space-y-4" @submit.prevent="save">
      <div class="text-sm font-semibold text-gray-700 border-b pb-1">Anagrafica account</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-sm font-medium text-gray-700">Nome *</label>
          <input v-model="form.nome" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Email *</label>
          <input v-model="form.email" type="email" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div v-if="userId" class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700">Nuova password (opzionale)</label>
          <input v-model="form.newPassword" type="password" autocomplete="new-password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm max-w-xs" placeholder="Min. 6 caratteri">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Ragione sociale</label>
          <input v-model="form.ragione_sociale" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Status</label>
          <select v-model="form.status" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="pending">Pending</option>
            <option value="active">Active</option>
          </select>
        </div>
        <div class="flex gap-2 items-end sm:col-span-2">
          <div class="w-28 shrink-0">
            <label class="block text-sm font-medium text-gray-700">Prefisso</label>
            <select v-model="form.prefisso_telefono" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
              <option value="">—</option>
              <option v-for="p in prefissiItaliani" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
          <div class="flex-1">
            <label class="block text-sm font-medium text-gray-700">Telefono</label>
            <input v-model="form.telefono" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
        </div>
      </div>
      <div class="text-sm font-semibold text-gray-700 border-b pb-1">Dati fiscali (testata)</div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-sm font-medium text-gray-700">Partita IVA</label>
          <input v-model="form.partita_iva" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Codice REA</label>
          <input v-model="form.codice_rea" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Codice SDI</label>
          <input v-model="form.codice_sdi" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
      </div>
      <div class="text-sm font-semibold text-gray-700 border-b pb-1">Indirizzo di fatturazione (sede legale / fattura)</div>
      <p class="text-xs text-gray-600">Distinto dalle sedi operative (showroom / officina).</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700">Via</label>
          <input v-model="form.fatt_via" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">N. civico</label>
          <input v-model="form.fatt_numero_civico" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">CAP</label>
          <input v-model="form.fatt_cap" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Regione</label>
          <select v-model="form.fatt_regione" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="">—</option>
            <option v-for="r in regioniItaliane" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700">Provincia</label>
          <select v-model="form.fatt_provincia" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" :disabled="!form.fatt_regione">
            <option value="">—</option>
            <option v-for="p in provinceFatt" :key="p.sigla" :value="p.sigla">{{ p.sigla }} – {{ p.nome }}</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700">Comune</label>
          <input v-model="form.fatt_citta" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
        </div>
      </div>
      <div class="flex justify-end pt-2">
        <button type="submit" class="px-5 py-2.5 bg-[#90c149] text-white rounded-md text-sm font-medium hover:bg-[#7ba83a] disabled:opacity-50" :disabled="saving">
          {{ saving ? 'Salvataggio…' : 'Salva account e fatturazione' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { provinceItaliane, regioniItaliane, prefissiItaliani } from '~/utils/italiaGeo'

const props = defineProps({
  token: { type: String, default: '' },
  concessionarioId: { type: String, default: '' }
})
const emit = defineEmits(['saved'])

const loadError = ref('')
const saving = ref(false)
const userId = ref(null)
const form = ref({
  nome: '', email: '', newPassword: '', ragione_sociale: '', status: 'pending',
  telefono: '', prefisso_telefono: '', partita_iva: '', codice_rea: '', codice_sdi: '',
  fatt_via: '', fatt_numero_civico: '', fatt_cap: '', fatt_citta: '', fatt_provincia: '', fatt_regione: ''
})

const provinceFatt = computed(() => {
  const reg = form.value.fatt_regione
  if (!reg) return []
  return provinceItaliane.filter(p => p.regione === reg)
})

function headers () {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function load () {
  loadError.value = ''
  userId.value = null
  if (!props.concessionarioId || !props.token) return
  try {
    const r = await $fetch(`/api/admin/concessionario/${props.concessionarioId}/org`, { headers: headers() })
    const c = r.concessionario || {}
    const o = r.organizzazione || {}
    const f = r.fatturazione || {}
    userId.value = c.user_id || null
    form.value = {
      nome: c.nome || '',
      email: c.email || '',
      newPassword: '',
      ragione_sociale: o.ragione_sociale ?? c.ragione_sociale ?? '',
      status: c.status || 'pending',
      telefono: c.telefono || '',
      prefisso_telefono: c.prefisso_telefono || '',
      partita_iva: o.partita_iva ?? c.partita_iva ?? '',
      codice_rea: o.codice_rea ?? c.codice_rea ?? '',
      codice_sdi: o.codice_sdi ?? c.codice_sdi ?? '',
      fatt_via: f.fatt_via ?? o.fatt_via ?? '',
      fatt_numero_civico: f.fatt_numero_civico ?? o.fatt_numero_civico ?? '',
      fatt_cap: f.fatt_cap ?? o.fatt_cap ?? '',
      fatt_citta: f.fatt_citta ?? o.fatt_citta ?? '',
      fatt_provincia: f.fatt_provincia ?? o.fatt_provincia ?? '',
      fatt_regione: f.fatt_regione ?? o.fatt_regione ?? ''
    }
  } catch (e) {
    loadError.value = e?.data?.statusMessage || e?.data?.message || e?.message || 'Caricamento fallito'
  }
}

async function save () {
  if (!props.concessionarioId || !props.token) return
  saving.value = true
  try {
    const body = { ...form.value }
    if (!body.newPassword?.trim()) delete body.newPassword
    await $fetch(`/api/admin/concessionario/${props.concessionarioId}/org`, {
      method: 'PUT',
      headers: headers(),
      body
    })
    const np = form.value.newPassword?.trim()
    emit('saved', np ? { newPassword: np } : {})
    form.value.newPassword = ''
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Errore salvataggio')
  } finally {
    saving.value = false
  }
}

watch(() => form.value.fatt_regione, () => {
  const reg = form.value.fatt_regione
  const ok = provinceItaliane.some(p => p.regione === reg && p.sigla === form.value.fatt_provincia)
  if (!ok) form.value.fatt_provincia = ''
})

watch(() => [props.concessionarioId, props.token], () => {
  if (props.concessionarioId && props.token) load()
}, { immediate: true })
</script>
