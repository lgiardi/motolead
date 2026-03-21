<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center flex-wrap gap-2">
      <h2 class="text-lg font-semibold text-gray-900">Moto (catalogo)</h2>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cerca marca, modello, allestimento..."
          class="rounded-md border border-gray-300 px-3 py-1.5 text-sm w-56 focus:ring-[#90c149] focus:border-[#90c149]"
        />
        <button
          type="button"
          class="bg-[#90c149] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-[#7ba83a]"
          @click="openForm()"
        >
          Aggiungi moto
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else class="bg-white rounded-lg shadow overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Foto</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Marca</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Modello</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Allestimento</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Categoria</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Prezzo</th>
            <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Azioni</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="m in listFiltered" :key="m.id" class="hover:bg-gray-50">
            <td class="px-4 py-2">
              <img v-if="m.immagine_copertina" :src="m.immagine_copertina" :alt="m.marca + ' ' + m.modello" class="h-10 w-14 object-cover rounded">
              <span v-else class="text-gray-400 text-xs">—</span>
            </td>
            <td class="px-4 py-2 text-sm text-gray-900">{{ m.marca }}</td>
            <td class="px-4 py-2 text-sm text-gray-900">{{ m.modello }}</td>
            <td class="px-4 py-2 text-sm text-gray-600 max-w-[180px] truncate" :title="m.allestimento || ''">{{ m.allestimento || '—' }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ m.categoria || '—' }}</td>
            <td class="px-4 py-2 text-sm text-gray-600">{{ m.prezzo != null ? '€ ' + Number(m.prezzo).toLocaleString() : '—' }}</td>
            <td class="px-4 py-2 text-right whitespace-nowrap">
              <button type="button" class="text-[#90c149] hover:underline text-sm mr-2" @click="openForm(m)">Modifica</button>
              <button type="button" class="text-red-600 hover:underline text-sm" @click="confirmDelete(m)">Elimina</button>
            </td>
          </tr>
        </tbody>
      </table>
      <!-- Paginazione -->
      <div v-if="total > 0" class="px-4 py-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm text-gray-600">
          Mostrate {{ (currentPage - 1) * pageSize + 1 }}–{{ Math.min(currentPage * pageSize, total) }} di {{ total }}
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            :disabled="currentPage <= 1"
            class="px-3 py-1.5 rounded border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            @click="goToPage(currentPage - 1)"
          >
            Precedente
          </button>
          <span class="text-sm text-gray-600">
            Pagina {{ currentPage }} di {{ totalPages }}
          </span>
          <button
            type="button"
            :disabled="currentPage >= totalPages"
            class="px-3 py-1.5 rounded border text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            @click="goToPage(currentPage + 1)"
          >
            Successiva
          </button>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
      <div class="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div class="p-4 border-b border-gray-200 shrink-0">
          <h3 class="text-lg font-semibold">{{ editing ? 'Modifica moto' : 'Nuova moto' }}</h3>
        </div>
        <form class="flex flex-col min-h-0" @submit.prevent="save">
          <div class="p-4 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3">
            <!-- Identificativi -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1">Identificativi</div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Marca *</label>
              <select
                v-model="form.marca"
                required
                class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm bg-white"
              >
                <option value="" disabled>Seleziona marca</option>
                <option
                  v-for="opt in marcaSelectOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
              <p v-if="marcheLoadError" class="mt-1 text-xs text-red-600">{{ marcheLoadError }}</p>
              <p v-else-if="!marcheLoading && marcheList.length === 0" class="mt-1 text-xs text-amber-700">
                Nessuna marca in anagrafica. Aggiungile nella sezione <strong>Marche</strong> dell’admin.
              </p>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Modello *</label>
              <input v-model="form.modello" type="text" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Allestimento</label>
              <input v-model="form.allestimento" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="es. versione base..." />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Categoria</label>
              <input v-model="form.categoria" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Naked, Scooter..." />
            </div>

            <!-- Prezzo e disponibilità -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Prezzo e disponibilità</div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Prezzo (€)</label>
              <input v-model.number="form.prezzo" type="number" step="0.01" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div class="flex items-center gap-4">
              <label class="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input v-model="form.is_disponibile" type="checkbox" class="rounded border-gray-300" /> Disponibile
              </label>
              <label class="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input v-model="form.is_promozione" type="checkbox" class="rounded border-gray-300" /> In promozione
              </label>
            </div>

            <!-- Motore -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Motore</div>
            <div><label class="block text-sm font-medium text-gray-700">Cilindrata (cc)</label><input v-model.number="form.cilindrata" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Potenza (CV)</label><input v-model.number="form.potenza" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Alimentazione</label><input v-model="form.alimentazione" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Trasmissione</label><input v-model="form.trasmissione" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Frizione</label><input v-model="form.frizione" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Raffreddamento</label><input v-model="form.raffreddamento" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Alesaggio (mm)</label><input v-model.number="form.alesaggio" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Corsa (mm)</label><input v-model.number="form.corsa" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Cilindri</label><input v-model.number="form.cilindri" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Configurazione cilindri</label><input v-model="form.configurazione_cilindri" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Disposizione cilindri</label><input v-model="form.disposizione_cilindri" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Inclinazione cilindri</label><input v-model="form.inclinazione_cilindri" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Inclinazione cilindri AV</label><input v-model="form.inclinazione_cilindri_av" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>

            <!-- Peso e dimensioni -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Peso e dimensioni</div>
            <div><label class="block text-sm font-medium text-gray-700">Peso a secco (kg)</label><input v-model.number="form.peso_a_secco" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Peso in ordine di marcia (kg)</label><input v-model.number="form.peso_in_ordine_di_marcia" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Lunghezza (mm)</label><input v-model.number="form.lunghezza" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Larghezza (mm)</label><input v-model.number="form.larghezza" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Altezza (mm)</label><input v-model.number="form.altezza" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Altezza min. da terra (mm)</label><input v-model.number="form.altezza_minima_da_terra" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Altezza sella min (mm)</label><input v-model.number="form.altezza_sella_da_terra_min" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Altezza sella max (mm)</label><input v-model.number="form.altezza_sella_da_terra_max" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Interasse (mm)</label><input v-model.number="form.interasse" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>

            <!-- Freni e ruote -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Freni e ruote</div>
            <div><label class="block text-sm font-medium text-gray-700">Freno anteriore</label><input v-model="form.freno_anteriore" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Freno posteriore</label><input v-model="form.freno_posteriore" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">ABS</label><input v-model="form.abs" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Ruota anteriore</label><input v-model="form.ruota_anteriore" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Ruota posteriore</label><input v-model="form.ruota_posteriore" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Tipo ruote</label><input v-model="form.tipo_ruote" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>

            <!-- Serbatoio e consumi -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Serbatoio e consumi</div>
            <div><label class="block text-sm font-medium text-gray-700">Capacità serbatoio (L)</label><input v-model.number="form.capacita_serbatoio_carburante" type="number" step="0.1" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Capacità riserva (L)</label><input v-model.number="form.capacita_riserva_carburante" type="number" step="0.1" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Consumo medio (L/100km)</label><input v-model.number="form.consumo_medio_vmtc" type="number" step="0.01" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>

            <!-- Produzione e altro -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Produzione e altro</div>
            <div><label class="block text-sm font-medium text-gray-700">Anno inizio produzione</label><input v-model.number="form.anno_inizio_produzione" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Anno fine produzione</label><input v-model.number="form.anno_fine_produzione" type="number" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Garanzia</label><input v-model="form.garanzia" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></div>
            <div><label class="block text-sm font-medium text-gray-700">Link</label><input v-model="form.link" type="url" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://..." /></div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Optional</label>
              <textarea v-model="form.optional" rows="2" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Optional, uno per riga o testo libero"></textarea>
            </div>

            <!-- Immagini -->
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Immagini</div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Immagine copertina (URL o carica file)</label>
              <div class="flex flex-wrap items-center gap-2 mt-1">
                <input v-model="form.immagine_copertina" type="text" class="flex-1 min-w-[200px] rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://..." />
                <label class="cursor-pointer px-3 py-2 rounded-md border border-gray-300 text-sm font-medium hover:bg-gray-50">
                  <input type="file" accept="image/*" class="hidden" :disabled="uploadingCover" @change="onCoverFileChange" />
                  {{ uploadingCover ? 'Caricamento...' : 'Carica immagine' }}
                </label>
              </div>
              <img v-if="form.immagine_copertina" :src="form.immagine_copertina" alt="Copertina" class="mt-2 h-24 object-contain rounded border" />
              <p v-if="uploadCoverError" class="mt-1 text-sm text-red-600">{{ uploadCoverError }}</p>
            </div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Altre immagini (URL, una per riga, o carica file)</label>
              <textarea v-model="form.immagini_gallery_text" rows="3" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="https://..."></textarea>
              <label class="inline-block mt-1 cursor-pointer px-3 py-2 rounded-md border border-gray-300 text-sm font-medium hover:bg-gray-50">
                <input type="file" accept="image/*" class="hidden" :disabled="uploadingGallery" @change="onGalleryFileChange" />
                {{ uploadingGallery ? 'Caricamento...' : 'Carica e aggiungi alla gallery' }}
              </label>
              <p v-if="uploadGalleryError" class="mt-1 text-sm text-red-600">{{ uploadGalleryError }}</p>
            </div>
          </div>
          <div class="p-4 border-t border-gray-200 flex justify-end gap-2 shrink-0">
            <button type="button" class="px-4 py-2 border border-gray-300 rounded-md text-sm" @click="showModal = false">Annulla</button>
            <button type="submit" class="px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium">Salva</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="toDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="toDelete = null">
      <div class="bg-white rounded-lg shadow-xl max-w-sm w-full p-6">
        <p class="text-gray-700">Eliminare <strong>{{ toDelete.marca }} {{ toDelete.modello }}</strong>?</p>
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
const marcheList = ref([])
const marcheLoading = ref(false)
const marcheLoadError = ref('')
const list = ref([])
const searchQuery = ref('')
const total = ref(0)
const loading = ref(true)
const showModal = ref(false)
const editing = ref(null)
const listFiltered = computed(() => {
  const q = (searchQuery.value || '').trim().toLowerCase()
  if (!q) return list.value
  return list.value.filter(m => {
    const marca = (m.marca || '').toLowerCase()
    const modello = (m.modello || '').toLowerCase()
    const allestimento = (m.allestimento || '').toLowerCase()
    const categoria = (m.categoria || '').toLowerCase()
    return marca.includes(q) || modello.includes(q) || allestimento.includes(q) || categoria.includes(q)
  })
})
const toDelete = ref(null)
function getDefaultForm() {
  return {
    marca: '', modello: '', allestimento: '', categoria: '',
    prezzo: null, cilindrata: null,
    immagine_copertina: '', immagini_gallery_text: '',
    is_disponibile: true, is_promozione: false,
    potenza: null, peso_a_secco: null, peso_in_ordine_di_marcia: null,
    alimentazione: '', trasmissione: '', frizione: '', raffreddamento: '',
    alesaggio: null, corsa: null, cilindri: null, configurazione_cilindri: '', disposizione_cilindri: '', inclinazione_cilindri: '', inclinazione_cilindri_av: '',
    lunghezza: null, larghezza: null, altezza: null, altezza_minima_da_terra: null,
    altezza_sella_da_terra_min: null, altezza_sella_da_terra_max: null, interasse: null,
    freno_anteriore: '', freno_posteriore: '', abs: '', ruota_anteriore: '', ruota_posteriore: '', tipo_ruote: '',
    capacita_serbatoio_carburante: null, capacita_riserva_carburante: null, consumo_medio_vmtc: null,
    anno_inizio_produzione: null, anno_fine_produzione: null, garanzia: '', optional: '', link: ''
  }
}

const form = ref(getDefaultForm())

/** Opzioni select marca da tabella `marche`; include valore attuale se non più in elenco */
const marcaSelectOptions = computed(() => {
  const seen = new Set()
  const opts = []
  const sorted = [...marcheList.value].sort((a, b) =>
    String(a.marca || a.nome || '').localeCompare(String(b.marca || b.nome || ''), 'it', { sensitivity: 'base' })
  )
  for (const r of sorted) {
    const v = String(r.marca || r.nome || '').trim()
    if (!v || seen.has(v)) continue
    seen.add(v)
    opts.push({ value: v, label: v })
  }
  const cur = String(form.value?.marca || '').trim()
  if (cur && !seen.has(cur)) {
    opts.unshift({ value: cur, label: `${cur} (non in elenco)` })
  }
  return opts
})

const uploadingCover = ref(false)
const uploadCoverError = ref('')
const uploadingGallery = ref(false)
const uploadGalleryError = ref('')

const pageSize = 20
const currentPage = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

function headers() {
  return props.token ? { Authorization: `Bearer ${props.token}` } : {}
}

async function loadMarche() {
  if (!props.token) return
  marcheLoading.value = true
  marcheLoadError.value = ''
  try {
    const rows = await $fetch('/api/admin/marche', { headers: headers() })
    marcheList.value = Array.isArray(rows) ? rows : []
  } catch (e) {
    marcheList.value = []
    marcheLoadError.value = e?.data?.statusMessage || e?.message || 'Impossibile caricare le marche'
  } finally {
    marcheLoading.value = false
  }
}

async function load() {
  if (!props.token) return
  loading.value = true
  try {
    const offset = (currentPage.value - 1) * pageSize
    const res = await $fetch(`/api/admin/motos?limit=${pageSize}&offset=${offset}`, { headers: headers() })
    list.value = res.data || []
    total.value = res.total ?? list.value.length
  } catch (e) {
    console.error(e)
    list.value = []
  } finally {
    loading.value = false
  }
}

function goToPage(page) {
  const p = Math.max(1, Math.min(page, totalPages.value))
  if (p === currentPage.value) return
  currentPage.value = p
  load()
}

async function openForm(item = null) {
  editing.value = item
  uploadCoverError.value = ''
  uploadGalleryError.value = ''
  loadMarche()
  if (item?.id) {
    try {
      const full = await $fetch(`/api/admin/moto/${item.id}`, { headers: headers() })
      const gallery = full.immagini_gallery
      const galleryText = Array.isArray(gallery) ? gallery.join('\n') : (gallery || '')
      form.value = { ...getDefaultForm(), ...full, immagini_gallery_text: galleryText }
      delete form.value.immagini_gallery
      delete form.value.id
      delete form.value.created_at
      delete form.value.updated_at
    } catch (e) {
      console.error(e)
      form.value = { ...getDefaultForm(), marca: item.marca, modello: item.modello, allestimento: item.allestimento || '', categoria: item.categoria || '', prezzo: item.prezzo, cilindrata: item.cilindrata, immagine_copertina: item.immagine_copertina || '', immagini_gallery_text: Array.isArray(item.immagini_gallery) ? item.immagini_gallery.join('\n') : (item.immagini_gallery || ''), is_disponibile: item.is_disponibile !== false, is_promozione: !!item.is_promozione }
    }
  } else {
    form.value = getDefaultForm()
  }
  showModal.value = true
}

async function onCoverFileChange(e) {
  const file = e.target?.files?.[0]
  if (!file || !props.token) return
  uploadingCover.value = true
  uploadCoverError.value = ''
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res = await $fetch('/api/admin/upload?type=moto', { method: 'POST', body: fd, headers: headers() })
    if (res?.url) form.value.immagine_copertina = res.url
  } catch (err) {
    uploadCoverError.value = err?.data?.statusMessage || err?.message || 'Errore upload'
  } finally {
    uploadingCover.value = false
    e.target.value = ''
  }
}

async function onGalleryFileChange(e) {
  const file = e.target?.files?.[0]
  if (!file || !props.token) return
  uploadingGallery.value = true
  uploadGalleryError.value = ''
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res = await $fetch('/api/admin/upload?type=moto', { method: 'POST', body: fd, headers: headers() })
    if (res?.url) {
      const t = form.value.immagini_gallery_text || ''
      form.value.immagini_gallery_text = t ? t.trimEnd() + '\n' + res.url : res.url
    }
  } catch (err) {
    uploadGalleryError.value = err?.data?.statusMessage || err?.message || 'Errore upload'
  } finally {
    uploadingGallery.value = false
    e.target.value = ''
  }
}

async function save() {
  if (!props.token) return
  try {
    const body = { ...form.value }
    body.immagine_copertina = body.immagine_copertina || null
    body.immagini_gallery = body.immagini_gallery_text ? body.immagini_gallery_text.trim().split(/\n/).map(u => u.trim()).filter(Boolean) : null
    delete body.immagini_gallery_text
    if (editing.value) {
      await $fetch(`/api/admin/moto/${editing.value.id}`, { method: 'PUT', headers: headers(), body })
    } else {
      await $fetch('/api/admin/moto', { method: 'POST', headers: headers(), body })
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
    await $fetch(`/api/admin/moto/${toDelete.value.id}`, { method: 'DELETE', headers: headers() })
    toDelete.value = null
    await load()
  } catch (e) {
    alert(e?.data?.message || e?.message || 'Errore eliminazione')
  }
}

watch(() => props.token, (t) => {
  if (t) {
    load()
    loadMarche()
  }
}, { immediate: true })
</script>
