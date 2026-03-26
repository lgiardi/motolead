<template>
  <section class="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4">
    <h2 class="text-lg font-semibold text-gray-900">Sedi operative</h2>
    <p class="text-sm text-gray-600">Indirizzi showroom/officina; distinti dalla sede legale in «Account e fatturazione».</p>
    <p v-if="loadError" class="text-sm text-red-700">{{ loadError }}</p>
    <template v-else>
      <div class="flex flex-wrap gap-2 justify-between items-center">
        <button
          type="button"
          class="text-sm px-3 py-1.5 border border-gray-300 rounded-md hover:bg-gray-50"
          @click="copyFromFatturazione"
        >
          Copia indirizzo da fatturazione
        </button>
        <button type="button" class="text-sm px-3 py-1.5 bg-[#90c149] text-white rounded-md font-medium" @click="startNewSede">
          Nuova sede
        </button>
      </div>
      <ul class="divide-y divide-gray-200 border border-gray-200 rounded-lg">
        <li v-for="s in sedi" :key="s.id" class="p-3 flex flex-wrap gap-2 justify-between items-start">
          <div>
            <p class="font-medium text-gray-900">
              {{ s.nome || s.citta || 'Sede' }}
              <span v-if="isPrincipale(s)" class="text-xs font-normal text-[#90c149]">(principale)</span>
            </p>
            <p class="text-sm text-gray-600">{{ formatIndirizzo(s) }}</p>
            <p class="text-xs text-gray-500 mt-1">
              <span v-if="s.offre_vendita !== false">Vendita</span>
              <span v-if="s.offre_vendita !== false && s.offre_assistenza !== false"> · </span>
              <span v-if="s.offre_assistenza !== false">Assistenza</span>
            </p>
          </div>
          <div class="flex gap-2 shrink-0">
            <button type="button" class="text-sm text-[#90c149] hover:underline" @click="editSede(s)">Modifica</button>
            <button
              v-if="!isPrincipale(s)"
              type="button"
              class="text-sm text-red-600 hover:underline"
              @click="removeSede(s)"
            >
              Elimina
            </button>
          </div>
        </li>
      </ul>
      <div v-if="sedi.length === 0" class="text-sm text-gray-500">Nessuna sede caricata.</div>

      <div v-if="showForm" class="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3">
        <h4 class="text-sm font-semibold text-gray-800">{{ editingSedeId ? 'Modifica sede' : 'Nuova sede' }}</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700">Nome sede (opzionale)</label>
            <input v-model="sedeForm.nome" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700">Via</label>
            <input v-model="sedeForm.via" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">N. civico</label>
            <input v-model="sedeForm.numero_civico" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">CAP</label>
            <input v-model="sedeForm.cap" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Regione</label>
            <select v-model="sedeForm.regione" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
              <option value="">—</option>
              <option v-for="r in regioniItaliane" :key="r" :value="r">{{ r }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700">Provincia</label>
            <select v-model="sedeForm.provincia" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" :disabled="!sedeForm.regione">
              <option value="">—</option>
              <option v-for="p in provinceSede" :key="p.sigla" :value="p.sigla">{{ p.sigla }} – {{ p.nome }}</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium text-gray-700">Comune</label>
            <input v-model="sedeForm.citta" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
          </div>
          <div class="flex gap-2 items-end sm:col-span-2">
            <div class="w-28 shrink-0">
              <label class="block text-sm font-medium text-gray-700">Prefisso</label>
              <select v-model="sedeForm.prefisso_telefono" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="">—</option>
                <option v-for="p in prefissiItaliani" :key="p" :value="p">{{ p }}</option>
              </select>
            </div>
            <div class="flex-1">
              <label class="block text-sm font-medium text-gray-700">Telefono</label>
              <input v-model="sedeForm.telefono" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
            </div>
          </div>
          <div class="sm:col-span-2 flex flex-wrap gap-6">
            <label class="inline-flex items-center gap-2 text-sm text-gray-800">
              <input v-model="sedeForm.offre_vendita" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]">
              Vendita / showroom
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-gray-800">
              <input v-model="sedeForm.offre_assistenza" type="checkbox" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]">
              Assistenza / officina
            </label>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="px-3 py-1.5 border border-gray-300 rounded-md text-sm" @click="cancelForm">Annulla</button>
          <button type="button" class="px-3 py-1.5 bg-[#90c149] text-white rounded-md text-sm font-medium" :disabled="saving" @click="saveSede">
            {{ saving ? 'Salvataggio…' : 'Salva sede' }}
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { prefissoPerProvincia, prefissiItaliani, provinceItaliane, regioniItaliane } from '~/utils/italiaGeo'

const props = defineProps({
  token: { type: String, default: '' },
  concessionarioId: { type: String, default: '' }
})
const emit = defineEmits(['saved'])

const loadError = ref('')
const saving = ref(false)
const sedi = ref([])
const orgSnap = ref(null)
const showForm = ref(false)
const editingSedeId = ref(null)
const sedeForm = ref(emptySedeForm())

function emptySedeForm () {
  return {
    nome: '', via: '', numero_civico: '', cap: '', regione: '', provincia: '', citta: '',
    telefono: '', prefisso_telefono: '', offre_vendita: true, offre_assistenza: true
  }
}

const provinceSede = computed(() => {
  const reg = sedeForm.value.regione
  if (!reg) return []
  return provinceItaliane.filter(p => p.regione === reg)
})

function headers () {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

function isPrincipale (s) {
  return s.legacy_concessionario_id && props.concessionarioId && s.legacy_concessionario_id === props.concessionarioId
}

function formatIndirizzo (s) {
  const parts = [s.via, s.numero_civico, s.cap, s.citta, s.provincia].filter(Boolean)
  return parts.length ? parts.join(', ') : '—'
}

async function load () {
  loadError.value = ''
  sedi.value = []
  orgSnap.value = null
  if (!props.concessionarioId || !props.token) return
  try {
    const [sediRes, orgRes] = await Promise.all([
      $fetch(`/api/admin/concessionario/${props.concessionarioId}/sedi`, { headers: headers() }),
      $fetch(`/api/admin/concessionario/${props.concessionarioId}/org`, { headers: headers() })
    ])
    sedi.value = sediRes.sedi || []
    orgSnap.value = orgRes
  } catch (e) {
    loadError.value = e?.data?.statusMessage || e?.data?.message || e?.message || 'Caricamento fallito'
  }
}

function copyFromFatturazione () {
  const o = orgSnap.value?.organizzazione || {}
  const f = orgSnap.value?.fatturazione || {}
  sedeForm.value.via = f.fatt_via || o.fatt_via || ''
  sedeForm.value.numero_civico = f.fatt_numero_civico || o.fatt_numero_civico || ''
  sedeForm.value.cap = f.fatt_cap || o.fatt_cap || ''
  sedeForm.value.citta = f.fatt_citta || o.fatt_citta || ''
  sedeForm.value.provincia = f.fatt_provincia || o.fatt_provincia || ''
  sedeForm.value.regione = f.fatt_regione || o.fatt_regione || ''
  showForm.value = true
}

function startNewSede () {
  editingSedeId.value = null
  sedeForm.value = emptySedeForm()
  showForm.value = true
}

function editSede (s) {
  editingSedeId.value = s.id
  sedeForm.value = {
    nome: s.nome || '',
    via: s.via || '',
    numero_civico: s.numero_civico || '',
    cap: s.cap || '',
    regione: s.regione || '',
    provincia: s.provincia || '',
    citta: s.citta || '',
    telefono: s.telefono || '',
    prefisso_telefono: s.prefisso_telefono || '',
    offre_vendita: s.offre_vendita !== false,
    offre_assistenza: s.offre_assistenza !== false
  }
  showForm.value = true
}

function cancelForm () {
  showForm.value = false
  editingSedeId.value = null
  sedeForm.value = emptySedeForm()
}

async function saveSede () {
  if (!props.concessionarioId || !props.token) return
  if (!sedeForm.value.offre_vendita && !sedeForm.value.offre_assistenza) {
    alert('Indica almeno vendita e/o assistenza.')
    return
  }
  saving.value = true
  try {
    const body = { ...sedeForm.value }
    if (editingSedeId.value) {
      await $fetch(`/api/admin/concessionario/${props.concessionarioId}/sede/${editingSedeId.value}`, {
        method: 'PUT',
        headers: headers(),
        body
      })
    } else {
      await $fetch(`/api/admin/concessionario/${props.concessionarioId}/sedi`, {
        method: 'POST',
        headers: headers(),
        body
      })
    }
    await load()
    cancelForm()
    emit('saved')
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Errore salvataggio')
  } finally {
    saving.value = false
  }
}

async function removeSede (s) {
  if (!props.concessionarioId || !props.token) return
  if (!confirm('Eliminare questa sede?')) return
  try {
    await $fetch(`/api/admin/concessionario/${props.concessionarioId}/sede/${s.id}`, {
      method: 'DELETE',
      headers: headers()
    })
    await load()
    emit('saved')
  } catch (e) {
    alert(e?.data?.statusMessage || e?.data?.message || e?.message || 'Eliminazione non consentita o errore')
  }
}

watch(() => sedeForm.value.regione, () => {
  const reg = sedeForm.value.regione
  const ok = provinceItaliane.some(p => p.regione === reg && p.sigla === sedeForm.value.provincia)
  if (!ok) sedeForm.value.provincia = ''
})

watch(() => sedeForm.value.provincia, (sigla) => {
  if (sigla && prefissoPerProvincia[sigla]) {
    sedeForm.value.prefisso_telefono = prefissoPerProvincia[sigla]
  }
})

watch(() => [props.concessionarioId, props.token], () => {
  if (props.concessionarioId && props.token) load()
}, { immediate: true })

defineExpose({ load })
</script>
