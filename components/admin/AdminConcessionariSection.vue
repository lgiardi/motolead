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
          @click="openForm()"
        >
          Aggiungi concessionario
        </button>
      </div>
    </div>
    <div v-if="loading" class="text-gray-500 py-4">Caricamento...</div>
    <div v-else-if="listFiltered.length === 0" class="bg-white rounded-lg border border-gray-200 p-6 text-center text-gray-500">
      {{ list.length === 0 ? 'Nessun concessionario.' : `Nessun risultato per «${searchQuery}».` }}
    </div>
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
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Password</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="c in listFiltered" :key="c.id" class="hover:bg-gray-50">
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
            <td class="px-4 py-2 text-sm font-mono text-gray-600 max-w-[140px] truncate" :title="passwordsByConcessionarioId[c.id] || ''">{{ passwordsByConcessionarioId[c.id] || '—' }}</td>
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
            <div v-if="!editing">
              <label class="block text-sm font-medium text-gray-700">Password (opzionale)</label>
              <input v-model="form.password" type="password" autocomplete="new-password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Lascia vuoto per generare automaticamente" />
            </div>
            <div v-if="editing && editing.user_id" class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Password account (visibile solo se creata/impostata in questa sessione)</label>
              <p v-if="passwordsByConcessionarioId[editing.id]" class="mt-1 p-2 bg-gray-100 rounded font-mono text-sm break-all">{{ passwordsByConcessionarioId[editing.id] }}</p>
              <p v-else class="mt-1 text-sm text-gray-500">Non disponibile (non è stata creata in questa sessione). Usa «Nuova password» sotto per impostarne una.</p>
              <label class="block text-sm font-medium text-gray-700 mt-2">Nuova password (opzionale, lascia vuoto per non cambiare)</label>
              <input v-model="form.newPassword" type="password" autocomplete="new-password" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm max-w-xs" placeholder="Min. 6 caratteri" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Ragione sociale</label>
              <input v-model="form.ragione_sociale" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Ragione sociale / P.IVA" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Tipo concessionario</label>
              <select v-model="form.tipo_concessionario" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="">— Seleziona —</option>
                <option value="ufficiale">Ufficiali</option>
                <option value="selezionato">Selezionati</option>
                <option value="multimarca">Multimarca</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Status</label>
              <select v-model="form.status" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="pending">Pending</option>
                <option value="active">Active</option>
              </select>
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
            <div class="md:col-span-2 lg:col-span-3 rounded-lg border border-dashed border-[#90c149]/70 bg-[#90c149]/5 p-3 space-y-2">
              <p class="text-sm font-medium text-gray-800">Precompila da cache Google (solo indirizzo)</p>
              <p class="text-xs text-gray-600">Ricerca in <code class="bg-white px-1 rounded text-[11px]">google_places_cache</code>. «Applica» salva subito su questo concessionario via, CAP, comune, provincia, regione.</p>
              <div class="flex flex-wrap gap-2 items-end">
                <div class="flex-1 min-w-[160px]">
                  <label class="block text-xs font-medium text-gray-600">Cerca (nome attività)</label>
                  <input v-model="autofillQ" type="text" class="mt-0.5 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" placeholder="es. nome su Google" @keydown.enter.prevent="runAutofillSearch" />
                </div>
                <div class="w-36">
                  <label class="block text-xs font-medium text-gray-600">Città (opz.)</label>
                  <input v-model="autofillCitta" type="text" class="mt-0.5 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm" placeholder="filtro" />
                </div>
                <button type="button" class="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50" :disabled="autofillLoading" @click="runAutofillSearch">
                  {{ autofillLoading ? '…' : 'Cerca' }}
                </button>
              </div>
              <p v-if="!editing" class="text-xs text-amber-700">Salva prima il concessionario, poi riapri «Modifica» per applicare dalla cache.</p>
              <p v-if="autofillError" class="text-xs text-red-600">{{ autofillError }}</p>
              <ul v-if="autofillResults.length" class="max-h-40 overflow-y-auto divide-y divide-gray-200 border border-gray-200 rounded-md bg-white text-sm">
                <li v-for="r in autofillResults" :key="r.cache_id" class="px-2 py-2 flex justify-between gap-2 items-start">
                  <div class="min-w-0">
                    <div class="font-medium text-gray-900 truncate">{{ r.label }}</div>
                    <div class="text-xs text-gray-500">{{ r.subtitle }}</div>
                  </div>
                  <button type="button" class="shrink-0 text-[#90c149] text-xs font-semibold hover:underline disabled:opacity-50" :disabled="!editing || autofillApplyLoading" @click="applyAutofillFromCache(r)">
                    Applica
                  </button>
                </li>
              </ul>
            </div>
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
            <div class="md:col-span-2 lg:col-span-3 text-sm font-semibold text-gray-700 border-b border-gray-200 pb-1 mt-2">Marche ufficiali</div>
            <div class="md:col-span-2 lg:col-span-3 rounded bg-gray-50 p-3 text-xs text-gray-600 mb-2">
              Seleziona solo le marche per cui il concessionario è <strong>ufficiale</strong> (compare sui siti web ufficiali del marchio). Al momento gestiamo solo questi.
            </div>
            <div class="md:col-span-2 lg:col-span-3">
              <label class="block text-sm font-medium text-gray-700">Marche ufficiali (presenti sui siti ufficiali)</label>
              <div class="mt-2 flex flex-wrap gap-3">
                <label v-for="m in marcheList" :key="'u-' + m.marca" class="inline-flex items-center gap-2 cursor-pointer">
                  <input v-model="form.marche_ufficiali" type="checkbox" :value="m.marca" class="rounded border-gray-300 text-[#90c149] focus:ring-[#90c149]" />
                  <span class="text-sm text-gray-700">{{ m.marca }}</span>
                </label>
              </div>
              <p v-if="marcheList.length === 0" class="mt-1 text-xs text-gray-500">Nessuna marca in tabella. Aggiungile dalla scheda Marche.</p>
            </div>
            <div v-if="editing && editing.user_id" class="rounded bg-gray-50 p-3 text-sm text-gray-700">
              <strong>Account collegato:</strong> Sì (accesso login attivo). Per rimuovere l’account usa «Elimina» con l’opzione sotto.
            </div>
            <div v-else-if="editing" class="rounded bg-gray-50 p-3 text-sm text-gray-500">
              Nessun account di accesso collegato (user_id assente).
            </div>
            <div v-if="createdPassword" class="md:col-span-2 lg:col-span-3 rounded-lg bg-green-50 border border-green-200 p-4">
              <p class="text-sm font-medium text-green-800">Concessionario creato. Nessuna email inviata.</p>
              <p class="text-sm text-green-700 mt-1">Password account (copia e conserva):</p>
              <p class="mt-2 p-3 bg-white rounded border border-green-200 font-mono text-sm break-all select-all">{{ createdPassword }}</p>
              <button type="button" class="mt-3 px-4 py-2 bg-[#90c149] text-white rounded-md text-sm font-medium" @click="closeFormAfterCreate()">Chiudi</button>
            </div>
          </div>
          <div v-if="!createdPassword" class="mt-6 flex justify-end gap-2">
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
const supabase = useSupabaseClient()
const list = ref([])
const searchQuery = ref('')
const loading = ref(true)
const showModal = ref(false)
const editing = ref(null)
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
  nome: '', email: '', password: '', newPassword: '', citta: '', provincia: '', telefono: '', prefisso_telefono: '',
  ragione_sociale: '', status: 'pending', tipo_concessionario: '', via: '', cap: '',
  numero_civico: '', regione: '', marche_ufficiali: []
})
const autofillQ = ref('')
const autofillCitta = ref('')
const autofillResults = ref([])
const autofillLoading = ref(false)
const autofillApplyLoading = ref(false)
const autofillError = ref('')

const marcheList = ref([])
const regioniItaliane = [
  'Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia',
  'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna',
  'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', "Valle d'Aosta", 'Veneto'
]
const provinceItaliane = [
  { sigla: 'AG', nome: 'Agrigento', regione: 'Sicilia' }, { sigla: 'AL', nome: 'Alessandria', regione: 'Piemonte' },
  { sigla: 'AN', nome: 'Ancona', regione: 'Marche' }, { sigla: 'AO', nome: 'Aosta', regione: "Valle d'Aosta" },
  { sigla: 'AR', nome: 'Arezzo', regione: 'Toscana' }, { sigla: 'AP', nome: 'Ascoli Piceno', regione: 'Marche' },
  { sigla: 'AT', nome: 'Asti', regione: 'Piemonte' }, { sigla: 'AV', nome: 'Avellino', regione: 'Campania' },
  { sigla: 'BA', nome: 'Bari', regione: 'Puglia' }, { sigla: 'BT', nome: 'Barletta-Andria-Trani', regione: 'Puglia' },
  { sigla: 'BL', nome: 'Belluno', regione: 'Veneto' }, { sigla: 'BN', nome: 'Benevento', regione: 'Campania' },
  { sigla: 'BG', nome: 'Bergamo', regione: 'Lombardia' }, { sigla: 'BI', nome: 'Biella', regione: 'Piemonte' },
  { sigla: 'BO', nome: 'Bologna', regione: 'Emilia-Romagna' }, { sigla: 'BZ', nome: 'Bolzano', regione: 'Trentino-Alto Adige' },
  { sigla: 'BS', nome: 'Brescia', regione: 'Lombardia' }, { sigla: 'BR', nome: 'Brindisi', regione: 'Puglia' },
  { sigla: 'CA', nome: 'Cagliari', regione: 'Sardegna' }, { sigla: 'CL', nome: 'Caltanissetta', regione: 'Sicilia' },
  { sigla: 'CB', nome: 'Campobasso', regione: 'Molise' }, { sigla: 'CE', nome: 'Caserta', regione: 'Campania' },
  { sigla: 'CT', nome: 'Catania', regione: 'Sicilia' }, { sigla: 'CZ', nome: 'Catanzaro', regione: 'Calabria' },
  { sigla: 'CH', nome: 'Chieti', regione: 'Abruzzo' }, { sigla: 'CO', nome: 'Como', regione: 'Lombardia' },
  { sigla: 'CS', nome: 'Cosenza', regione: 'Calabria' }, { sigla: 'CR', nome: 'Cremona', regione: 'Lombardia' },
  { sigla: 'KR', nome: 'Crotone', regione: 'Calabria' }, { sigla: 'CN', nome: 'Cuneo', regione: 'Piemonte' },
  { sigla: 'EN', nome: 'Enna', regione: 'Sicilia' }, { sigla: 'FM', nome: 'Fermo', regione: 'Marche' },
  { sigla: 'FE', nome: 'Ferrara', regione: 'Emilia-Romagna' }, { sigla: 'FI', nome: 'Firenze', regione: 'Toscana' },
  { sigla: 'FG', nome: 'Foggia', regione: 'Puglia' }, { sigla: 'FC', nome: 'Forlì-Cesena', regione: 'Emilia-Romagna' },
  { sigla: 'FR', nome: 'Frosinone', regione: 'Lazio' }, { sigla: 'GE', nome: 'Genova', regione: 'Liguria' },
  { sigla: 'GO', nome: 'Gorizia', regione: 'Friuli-Venezia Giulia' }, { sigla: 'GR', nome: 'Grosseto', regione: 'Toscana' },
  { sigla: 'IM', nome: 'Imperia', regione: 'Liguria' }, { sigla: 'IS', nome: 'Isernia', regione: 'Molise' },
  { sigla: 'AQ', nome: "L'Aquila", regione: 'Abruzzo' }, { sigla: 'SP', nome: 'La Spezia', regione: 'Liguria' },
  { sigla: 'LT', nome: 'Latina', regione: 'Lazio' }, { sigla: 'LE', nome: 'Lecce', regione: 'Puglia' },
  { sigla: 'LC', nome: 'Lecco', regione: 'Lombardia' }, { sigla: 'LO', nome: 'Lodi', regione: 'Lombardia' },
  { sigla: 'LU', nome: 'Lucca', regione: 'Toscana' }, { sigla: 'MC', nome: 'Macerata', regione: 'Marche' },
  { sigla: 'MN', nome: 'Mantova', regione: 'Lombardia' }, { sigla: 'MS', nome: 'Massa-Carrara', regione: 'Toscana' },
  { sigla: 'MT', nome: 'Matera', regione: 'Basilicata' }, { sigla: 'ME', nome: 'Messina', regione: 'Sicilia' },
  { sigla: 'MI', nome: 'Milano', regione: 'Lombardia' }, { sigla: 'MO', nome: 'Modena', regione: 'Emilia-Romagna' },
  { sigla: 'MB', nome: 'Monza e Brianza', regione: 'Lombardia' }, { sigla: 'NA', nome: 'Napoli', regione: 'Campania' },
  { sigla: 'NO', nome: 'Novara', regione: 'Piemonte' }, { sigla: 'NU', nome: 'Nuoro', regione: 'Sardegna' },
  { sigla: 'OR', nome: 'Oristano', regione: 'Sardegna' }, { sigla: 'PD', nome: 'Padova', regione: 'Veneto' },
  { sigla: 'PA', nome: 'Palermo', regione: 'Sicilia' }, { sigla: 'PR', nome: 'Parma', regione: 'Emilia-Romagna' },
  { sigla: 'PV', nome: 'Pavia', regione: 'Lombardia' }, { sigla: 'PG', nome: 'Perugia', regione: 'Umbria' },
  { sigla: 'PU', nome: 'Pesaro e Urbino', regione: 'Marche' }, { sigla: 'PE', nome: 'Pescara', regione: 'Abruzzo' },
  { sigla: 'PC', nome: 'Piacenza', regione: 'Emilia-Romagna' }, { sigla: 'PI', nome: 'Pisa', regione: 'Toscana' },
  { sigla: 'PT', nome: 'Pistoia', regione: 'Toscana' }, { sigla: 'PN', nome: 'Pordenone', regione: 'Friuli-Venezia Giulia' },
  { sigla: 'PZ', nome: 'Potenza', regione: 'Basilicata' }, { sigla: 'PO', nome: 'Prato', regione: 'Toscana' },
  { sigla: 'RG', nome: 'Ragusa', regione: 'Sicilia' }, { sigla: 'RA', nome: 'Ravenna', regione: 'Emilia-Romagna' },
  { sigla: 'RE', nome: "Reggio nell'Emilia", regione: 'Emilia-Romagna' }, { sigla: 'RI', nome: 'Rieti', regione: 'Lazio' },
  { sigla: 'RO', nome: 'Rovigo', regione: 'Veneto' }, { sigla: 'SA', nome: 'Salerno', regione: 'Campania' },
  { sigla: 'SS', nome: 'Sassari', regione: 'Sardegna' }, { sigla: 'SV', nome: 'Savona', regione: 'Liguria' },
  { sigla: 'SI', nome: 'Siena', regione: 'Toscana' }, { sigla: 'SR', nome: 'Siracusa', regione: 'Sicilia' },
  { sigla: 'SO', nome: 'Sondrio', regione: 'Lombardia' }, { sigla: 'SU', nome: 'Sud Sardegna', regione: 'Sardegna' },
  { sigla: 'TA', nome: 'Taranto', regione: 'Puglia' }, { sigla: 'TE', nome: 'Teramo', regione: 'Abruzzo' },
  { sigla: 'TR', nome: 'Terni', regione: 'Umbria' }, { sigla: 'TO', nome: 'Torino', regione: 'Piemonte' },
  { sigla: 'TP', nome: 'Trapani', regione: 'Sicilia' }, { sigla: 'TN', nome: 'Trento', regione: 'Trentino-Alto Adige' },
  { sigla: 'TV', nome: 'Treviso', regione: 'Veneto' }, { sigla: 'TS', nome: 'Trieste', regione: 'Friuli-Venezia Giulia' },
  { sigla: 'UD', nome: 'Udine', regione: 'Friuli-Venezia Giulia' }, { sigla: 'VA', nome: 'Varese', regione: 'Lombardia' },
  { sigla: 'VB', nome: 'Verbano-Cusio-Ossola', regione: 'Piemonte' }, { sigla: 'VE', nome: 'Venezia', regione: 'Veneto' },
  { sigla: 'VC', nome: 'Vercelli', regione: 'Piemonte' }, { sigla: 'VR', nome: 'Verona', regione: 'Veneto' },
  { sigla: 'VV', nome: 'Vibo Valentia', regione: 'Calabria' }, { sigla: 'VI', nome: 'Vicenza', regione: 'Veneto' },
  { sigla: 'VT', nome: 'Viterbo', regione: 'Lazio' },
  { sigla: 'LI', nome: 'Livorno', regione: 'Toscana' }, { sigla: 'RN', nome: 'Rimini', regione: 'Emilia-Romagna' },
  { sigla: 'RC', nome: 'Reggio di Calabria', regione: 'Calabria' }, { sigla: 'CI', nome: 'Carbonia-Iglesias', regione: 'Sardegna' }
]
const provincePerRegione = computed(() => {
  const reg = form.value.regione
  if (!reg) return []
  return provinceItaliane.filter(p => p.regione === reg)
})
// Prefisso telefonico principale per capoluogo di provincia
const prefissoPerProvincia = {
  AG: '0922', AL: '0131', AN: '071', AO: '0165', AR: '0575', AP: '0736', AT: '0141', AV: '0825', BA: '080',
  BT: '0883', BL: '0437', BN: '0824', BG: '035', BI: '015', BO: '051', BZ: '0471', BS: '030', BR: '0831',
  CA: '070', CL: '0934', CB: '0874', CE: '0823', CT: '095', CZ: '0961', CH: '0872', CO: '031', CS: '0984',
  CR: '0372', KR: '0962', CN: '0171', EN: '0935', FM: '0734', FE: '0532', FI: '055', FG: '0881', FC: '0543',
  FR: '0775', GE: '010', GO: '0481', GR: '0564', IM: '0183', IS: '0865', AQ: '0862', SP: '0187', LT: '0773',
  LE: '0832', LC: '0341', LO: '0371', LU: '0583', MC: '0733', MN: '0376', MS: '0585', MT: '0835', ME: '090',
  MI: '02', MO: '059', MB: '039', NA: '081', NO: '0321', NU: '0784', OR: '0783', PD: '049', PA: '091',
  PR: '0521', PV: '0382', PG: '075', PU: '0721', PE: '085', PC: '0523', PI: '050', PT: '0573', PN: '0434',
  PZ: '0971', PO: '0574', RG: '0932', RA: '0544', RE: '0522', RI: '0746', RO: '0425', SA: '089', SS: '079',
  SV: '019', SI: '0577', SR: '0931', SO: '0342', SU: '0781', TA: '099', TE: '0861', TR: '0744', TO: '011',
  TP: '0923', TN: '0461', TV: '0422', TS: '040', UD: '0432', VA: '0332', VB: '0323', VE: '041', VC: '0161',
  VR: '045', VV: '0963', VI: '0444', VT: '0761', LI: '0586', RN: '0541', RC: '0965', CI: '0781'
}
const prefissiItaliani = [
  '010', '011', '0121', '0122', '0123', '0124', '0125', '0131', '0141', '015',
  '0161', '0163', '0165', '0166', '0171', '0172', '0173', '0174', '0175', '0183',
  '0184', '0185', '0187', '019', '02', '030', '031', '0321', '0322', '0323', '0324',
  '0331', '0341', '0342', '0343', '0344', '0345', '035', '0362', '0363', '0364',
  '0365', '0371', '0372', '0376', '0382', '039', '040', '041', '0421', '0422', '0423', '0424',
  '0425', '0426', '0432', '0434', '0437', '0438', '0444', '0445', '0461', '0471',
  '0481', '049', '050', '051', '0521', '0522', '0523', '0532', '0535', '0536',
  '0541', '0543', '0544', '0545', '0547', '055', '0564', '0565', '0566', '0571',
  '0572', '0573', '0574', '0575', '0577', '0583', '0584', '0585', '0586', '0587',
  '0588', '059', '06', '070', '071', '0721', '0722', '0731', '0732', '0733', '0734',
  '0735', '0736', '0737', '075', '0744', '0746', '0761', '0765', '0771', '0773', '0774', '0775',
  '0776', '0781', '0782', '0783', '0784', '0785', '0789', '079', '080', '081',
  '0823', '0824', '0825', '0831', '0832', '085', '0861', '0862', '0863', '0864',
  '0865', '0872', '0873', '0874', '0875', '0881', '0882', '0883', '0884', '0885',
  '089', '090', '091', '0921', '0931', '0932', '0933', '0941', '0942', '095',
  '0961', '0962', '0963', '0964', '0965', '0967', '0968', '0971', '0972', '0973',
  '0974', '0975', '0981', '0982', '0983', '0984', '0985', '099'
]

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
  try {
    list.value = await $fetch('/api/admin/concessionari', { headers: headers() })
  } catch (e) {
    console.error(e)
    list.value = []
  } finally {
    loading.value = false
  }
}

function resetAutofill () {
  autofillQ.value = ''
  autofillCitta.value = ''
  autofillResults.value = []
  autofillError.value = ''
}

async function runAutofillSearch () {
  autofillError.value = ''
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? props.token
  if (!token) {
    autofillError.value = 'Sessione non valida'
    return
  }
  autofillLoading.value = true
  try {
    const res = await $fetch('/api/admin/places-autofill/search', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { q: autofillQ.value, citta: autofillCitta.value || undefined }
    })
    autofillResults.value = res.results || []
    if (res.message && autofillResults.value.length === 0) autofillError.value = res.message
  } catch (e) {
    autofillResults.value = []
    autofillError.value = e?.data?.statusMessage || e?.message || 'Errore ricerca'
  } finally {
    autofillLoading.value = false
  }
}

async function applyAutofillFromCache (row) {
  if (!editing.value?.id) return
  autofillError.value = ''
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? props.token
  if (!token) {
    autofillError.value = 'Sessione non valida'
    return
  }
  autofillApplyLoading.value = true
  try {
    const res = await $fetch('/api/admin/places-autofill/apply', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { concessionario_id: editing.value.id, cache_id: row.cache_id }
    })
    const d = res.data || res.geo
    if (d) {
      form.value.via = d.via || ''
      form.value.cap = d.cap || ''
      form.value.citta = d.citta || ''
      form.value.provincia = d.provincia || ''
      form.value.regione = d.regione || ''
      form.value.numero_civico = d.numero_civico || ''
    }
  } catch (e) {
    autofillError.value = e?.data?.statusMessage || e?.message || 'Errore applicazione'
  } finally {
    autofillApplyLoading.value = false
  }
}

function openForm(item = null) {
  editing.value = item
  resetAutofill()
  if (marcheList.value.length === 0) loadMarche()
  if (item) {
    const marcheUff = Array.isArray(item.marche_ufficiali) ? item.marche_ufficiali : []
    form.value = {
      nome: item.nome || '',
      email: item.email || '',
      password: '',
      newPassword: '',
      citta: item.citta || '',
      provincia: item.provincia || '',
      telefono: item.telefono || '',
      prefisso_telefono: item.prefisso_telefono || '',
      ragione_sociale: item.ragione_sociale || '',
      status: item.status || 'pending',
      tipo_concessionario: item.tipo_concessionario || '',
      via: item.via || '',
      cap: item.cap || '',
      numero_civico: item.numero_civico || '',
      regione: item.regione || '',
      marche_ufficiali: [...marcheUff]
    }
  } else {
    form.value = {
      nome: '', email: '', password: '', newPassword: '', citta: '', provincia: '', telefono: '', prefisso_telefono: '',
      ragione_sociale: '', status: 'pending', tipo_concessionario: '', via: '', cap: '',
      numero_civico: '', regione: '', marche_ufficiali: []
    }
  }
  showModal.value = true
}

const createdPassword = ref(null)

function closeFormAfterCreate() {
  createdPassword.value = null
  showModal.value = false
}

async function save() {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token ?? props.token
  if (!token) {
    alert('Sessione scaduta. Effettua di nuovo l\'accesso.')
    return
  }
  const authHeaders = { Authorization: `Bearer ${token}` }
  try {
    const body = { ...form.value }
    if (editing.value) {
      await $fetch(`/api/admin/concessionario/${editing.value.id}`, { method: 'PUT', headers: authHeaders, body })
      if (body.newPassword?.trim()) passwordsByConcessionarioId.value[editing.value.id] = body.newPassword.trim()
      createdPassword.value = null
      showModal.value = false
    } else {
      const res = await $fetch('/api/admin/concessionario', { method: 'POST', headers: authHeaders, body })
      const pwd = res?.generatedPassword ?? body.password ?? null
      createdPassword.value = pwd
      if (pwd && res?.id) passwordsByConcessionarioId.value[res.id] = pwd
    }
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
