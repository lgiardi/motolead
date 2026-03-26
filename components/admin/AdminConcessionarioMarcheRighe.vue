<template>
  <div class="md:col-span-2 lg:col-span-3 space-y-3">
    <div class="rounded-lg border border-gray-200 bg-gray-50/80 p-3 text-xs text-gray-700 space-y-1">
      <p class="font-medium text-gray-800">Marche gestite (unico elenco per tutte le sedi)</p>
      <p>Le qualifiche <strong>vendita</strong> e <strong>assistenza</strong> si impostano per marchio una sola volta. Ogni sede indica solo se fa vendita e/o assistenza: le sezioni sotto seguono la sede in anteprima (o la sede principale in creazione).</p>
      <p class="text-gray-600"><strong>Vendita</strong> e <strong>Assistenza</strong> sono sempre visibili affiancate; lo scorrimento è quello della pagina.</p>
    </div>
    <div>
      <label class="block text-xs font-medium text-gray-600 mb-1">Filtra elenco marche</label>
      <input
        v-model="marcaSearch"
        type="search"
        class="block w-full max-w-md rounded-md border border-gray-300 px-3 py-1.5 text-sm"
        placeholder="Digita per ridurre le opzioni…"
        autocomplete="off"
      >
    </div>
    <div class="space-y-3 border border-gray-100 rounded-lg p-2 bg-white">
      <div
        v-for="(row, i) in modelValue"
        :key="i"
        class="rounded-lg border border-gray-200 p-3 space-y-3 bg-gray-50/50"
      >
        <div class="flex flex-wrap gap-2 items-end justify-between">
          <div class="flex-1 min-w-[200px]">
            <label class="block text-xs font-medium text-gray-600 mb-0.5">Marca</label>
            <select
              :value="row.marca"
              class="block w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
              @change="patchRow(i, { marca: $event.target.value })"
            >
              <option value="">— Seleziona marca —</option>
              <option v-for="m in marchePickable(i)" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
          <button
            type="button"
            class="text-sm text-red-600 hover:underline font-medium shrink-0"
            @click="removeRow(i)"
          >
            Rimuovi
          </button>
        </div>

        <div
          v-if="showVenditaTab || showAssistenzaTab"
          class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1"
        >
          <fieldset
            v-if="showVenditaTab"
            class="rounded-lg border border-gray-200 p-3 space-y-2 bg-white min-w-0"
          >
            <legend class="text-sm font-semibold text-gray-900 px-1 mb-1">Vendita</legend>
            <div class="grid grid-cols-1 gap-2">
              <label
                v-for="opt in QUALIFICHE_VENDITA_UI"
                :key="opt.value"
                class="flex items-start gap-2 cursor-pointer rounded-md border px-2 py-1.5"
                :class="row.qualifica_vendita === opt.value ? 'border-[#90c149] bg-[#90c149]/5' : 'border-gray-200 hover:bg-gray-50'"
              >
                <input
                  type="radio"
                  class="mt-0.5 border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                  :name="`qv-${i}`"
                  :value="opt.value"
                  :checked="row.qualifica_vendita === opt.value"
                  @change="setQualificaVendita(i, opt.value)"
                >
                <span class="text-sm text-gray-800 leading-tight">
                  {{ opt.label }}
                  <span class="block text-[11px] text-gray-500 font-normal">{{ opt.hint }}</span>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset
            v-if="showAssistenzaTab"
            class="rounded-lg border border-gray-200 p-3 space-y-2 bg-white min-w-0"
          >
            <legend class="text-sm font-semibold text-gray-900 px-1 mb-1">Assistenza</legend>
            <div class="grid grid-cols-1 gap-2">
              <label
                v-for="opt in QUALIFICHE_ASSISTENZA_UI"
                :key="opt.value"
                class="flex items-start gap-2 cursor-pointer rounded-md border px-2 py-1.5"
                :class="row.qualifica_assistenza === opt.value ? 'border-[#90c149] bg-[#90c149]/5' : 'border-gray-200 hover:bg-gray-50'"
              >
                <input
                  type="radio"
                  class="mt-0.5 border-gray-300 text-[#90c149] focus:ring-[#90c149]"
                  :name="`qa-${i}`"
                  :value="opt.value"
                  :checked="row.qualifica_assistenza === opt.value"
                  @change="setQualificaAssistenza(i, opt.value)"
                >
                <span class="text-sm text-gray-800 leading-tight">
                  {{ opt.label }}
                  <span class="block text-[11px] text-gray-500 font-normal">{{ opt.hint }}</span>
                </span>
              </label>
            </div>
          </fieldset>
        </div>
      </div>
      <p v-if="modelValue.length === 0" class="text-sm text-gray-500 py-4 text-center">Nessuna marca aggiunta. Usa il pulsante sotto.</p>
    </div>
    <button
      type="button"
      class="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-[#90c149] text-sm font-medium text-[#5a8a2e] hover:bg-[#90c149]/10"
      @click="addRow"
    >
      + Aggiungi marca
    </button>
    <p v-if="marcheList.length === 0" class="text-xs text-amber-700">Nessuna marca in anagrafica. Aggiungile dalla scheda Marche.</p>
  </div>
</template>

<script setup>
import {
  QUALIFICHE_ASSISTENZA_UI,
  QUALIFICHE_VENDITA_UI
} from '~/utils/marcaQualifiche'
import { defaultMarcaRowUi } from '~/utils/marcheConfigUi'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  marcheList: { type: Array, default: () => [] },
  /** Anteprima / sede principale: cosa offre la sede di riferimento */
  sedeOffreVendita: { type: Boolean, default: true },
  sedeOffreAssistenza: { type: Boolean, default: true }
})
const emit = defineEmits(['update:modelValue'])

const marcaSearch = ref('')

const showVenditaTab = computed(() => props.sedeOffreVendita !== false)
const showAssistenzaTab = computed(() => props.sedeOffreAssistenza !== false)

const marcheSorted = computed(() => {
  const names = props.marcheList.map((m) => m.marca).filter(Boolean)
  const uniq = [...new Set(names)]
  uniq.sort((a, b) => a.localeCompare(b, 'it'))
  const q = marcaSearch.value.trim().toLowerCase()
  if (!q) return uniq
  return uniq.filter((n) => n.toLowerCase().includes(q))
})

function marchePickable (rowIndex) {
  const chosen = new Set(
    props.modelValue
      .map((r, j) => (j !== rowIndex && r.marca ? String(r.marca).trim().toLowerCase() : null))
      .filter(Boolean)
  )
  return marcheSorted.value.filter((m) => !chosen.has(m.toLowerCase()))
}

function emitRows (next) {
  emit('update:modelValue', next)
}

function addRow () {
  emitRows([
    ...props.modelValue,
    defaultMarcaRowUi(showVenditaTab.value, showAssistenzaTab.value)
  ])
}

function removeRow (i) {
  emitRows(props.modelValue.filter((_, j) => j !== i))
}

function patchRow (i, patch) {
  emitRows(
    props.modelValue.map((r, j) => (j === i ? { ...r, ...patch } : r))
  )
}

function setQualificaVendita (i, val) {
  const r = props.modelValue[i]
  if (!r) return
  patchRow(i, {
    qualifica_vendita: val,
    qualifica: val,
    vendita: true
  })
}

function setQualificaAssistenza (i, val) {
  const r = props.modelValue[i]
  if (!r) return
  patchRow(i, {
    qualifica_assistenza: val,
    qualifica: showVenditaTab.value && r.vendita ? r.qualifica_vendita || r.qualifica : val,
    assistenza: true
  })
}
</script>
