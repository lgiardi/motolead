<template>
    <div class="bg-white rounded-2xl shadow-md p-6 mb-10">
      <h2 class="text-xl font-semibold mb-4">Filtri Avanzati</h2>
      
      <!-- Badge filtri attivi -->
      <div v-if="hasActiveFilters" class="mb-4 flex flex-wrap gap-2 items-center">
        <span class="text-sm font-medium text-gray-700">Filtri attivi:</span>
        <span 
          v-if="localFilters.citta"
          class="inline-flex items-center gap-1 px-3 py-1 bg-[#90c149] text-white rounded-full text-sm font-medium">
          Città: {{ localFilters.citta }}
          <button 
            @click="clearCitta"
            class="ml-1 hover:bg-[#7aa83f] rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro città">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
        <span 
          v-if="localFilters.categoria"
          class="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
          Tipologia: {{ localFilters.categoria }}
          <button 
            @click="localFilters.categoria = ''"
            class="ml-1 hover:bg-blue-200 rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro tipologia">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
        <span 
          v-if="localFilters.cilindrata"
          class="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
          Cilindrata: {{ getCilindrataLabel(Number(localFilters.cilindrata)) }}
          <button 
            @click="localFilters.cilindrata = ''"
            class="ml-1 hover:bg-purple-200 rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro cilindrata">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
        <span 
          v-if="localFilters.marca"
          class="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
          Marca: {{ localFilters.marca }}
          <button 
            @click="localFilters.marca = ''"
            class="ml-1 hover:bg-orange-200 rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro marca">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
        <span 
          v-if="localFilters.modello"
          class="inline-flex items-center gap-1 px-3 py-1 bg-pink-100 text-pink-800 rounded-full text-sm font-medium">
          Modello: {{ localFilters.modello }}
          <button 
            @click="localFilters.modello = ''"
            class="ml-1 hover:bg-pink-200 rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro modello">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
        <span 
          v-if="localFilters.allestimento"
          class="inline-flex items-center gap-1 px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-sm font-medium">
          Allestimento: {{ localFilters.allestimento }}
          <button 
            @click="localFilters.allestimento = ''"
            class="ml-1 hover:bg-teal-200 rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro allestimento">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </span>
      </div>
      
      <!-- Provincia - Riga separata sopra -->
      <div class="mb-4">
        <label class="block text-sm font-medium mb-1">Ricerca per provincia</label>
        <select 
          v-model="localFilters.provincia" 
          :class="[
            'w-full p-2 border rounded-lg transition-colors',
            localFilters.provincia ? 'border-[#90c149] bg-green-50' : 'border-gray-300'
          ]">
          <option value="">Tutta Italia</option>
          <option 
            v-for="p in provinceOptions" 
            :key="p.name" 
            :value="p.name">
            {{ p.name }}
          </option>
        </select>
      </div>

      <!-- Altri filtri - Riga sotto -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <!-- Tipologia -->
        <div>
          <label class="block text-sm font-medium mb-1">Tipologia</label>
          <select 
            v-model="localFilters.categoria" 
            :disabled="loadingStats" 
            :class="[
              'w-full p-2 border rounded-lg transition-colors',
              localFilters.categoria ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
            ]">
            <option value="">
              {{ loadingStats ? 'Caricamento...' : `Tutte le tipologie (${stats?.categorie?.length || 0})` }}
            </option>
            <option v-for="cat in categoriaOptions" :key="cat.name" :value="cat.name">
              {{ cat.name }} ({{ cat.count }})
            </option>
          </select>
        </div>
  
        <!-- Cilindrata -->
        <div>
          <label class="block text-sm font-medium mb-1">Cilindrata</label>
          <select 
            v-model="localFilters.cilindrata" 
            :disabled="loadingStats" 
            :class="[
              'w-full p-2 border rounded-lg transition-colors',
              localFilters.cilindrata ? 'border-purple-500 bg-purple-50' : 'border-gray-300'
            ]">
            <option value="">
              {{ loadingStats ? 'Caricamento...' : `Tutte le cilindrate (${groupedCilindrate.length})` }}
            </option>
            <option 
              v-for="cil in cilindrataOptions" 
              :key="cil.value" 
              :value="cil.value">
              {{ getCilindrataLabel(cil.value) }} ({{ cil.count }})
            </option>
          </select>
        </div>
  
        <!-- Marca -->
        <div>
          <label class="block text-sm font-medium mb-1">Marca</label>
          <select 
            v-model="localFilters.marca" 
            :disabled="loadingStats" 
            :class="[
              'w-full p-2 border rounded-lg transition-colors',
              localFilters.marca ? 'border-orange-500 bg-orange-50' : 'border-gray-300'
            ]">
            <option value="">
              {{ loadingStats ? 'Caricamento...' : `Tutte le marche (${stats?.marche?.length || 0})` }}
            </option>
            <option 
              v-for="marca in marcaOptions" 
              :key="marca.name" 
              :value="marca.name">
              {{ marca.name }} ({{ marca.count }})
            </option>
          </select>
        </div>
  
        <!-- Modello -->
        <div>
          <label class="block text-sm font-medium mb-1">Modello</label>
          <select 
            v-model="localFilters.modello" 
            :disabled="loadingStats" 
            :class="[
              'w-full p-2 border rounded-lg transition-colors',
              localFilters.modello ? 'border-pink-500 bg-pink-50' : 'border-gray-300'
            ]">
            <option value="">
              {{ loadingStats ? 'Caricamento...' : `Tutti i modelli (${stats?.modelli?.length || 0})` }}
            </option>
            <option 
              v-for="modello in modelloOptions" 
              :key="modello.name" 
              :value="modello.name">
              {{ modello.name }} ({{ modello.count }})
            </option>
          </select>
        </div>
  
        <!-- Allestimento -->
        <div>
          <label class="block text-sm font-medium mb-1">Allestimento</label>
          <select 
            v-model="localFilters.allestimento" 
            :disabled="loadingStats" 
            :class="[
              'w-full p-2 border rounded-lg transition-colors',
              localFilters.allestimento ? 'border-teal-500 bg-teal-50' : 'border-gray-300'
            ]">
            <option value="">
              {{ loadingStats ? 'Caricamento...' : `Tutti gli allestimenti (${stats?.allestimenti?.length || 0})` }}
            </option>
            <option 
              v-for="all in allestimentoOptions" 
              :key="all.name" 
              :value="all.name">
              {{ all.name }} ({{ all.count }})
            </option>
          </select>
        </div>
      </div>
  
      <div class="mt-4 flex justify-end">
        <button @click="$emit('reset')" class="px-4 py-2 rounded-lg bg-[#90c149] text-white hover:bg-[#7aa83f] transition-colors">Reset</button>
      </div>
    </div>
  </template>
  
  <script setup lang="ts">
  import { reactive, watch, computed, toRaw } from 'vue'
  
  const props = defineProps<{
    filters: {
      categoria: string
      cilindrata: string | number
      marca: string
      modello: string
      allestimento: string
      provincia: string
    }
    stats: {
      categorie: { name: string; count: number }[]
      cilindrate: { value: number; count: number }[]
      marche: { name: string; count: number }[]
      modelli: { name: string; count: number }[]
      allestimenti: { name: string; count: number }[]
      provincie: { name: string; count: number }[]
    }
    loadingStats?: boolean
  }>()

  const emit = defineEmits<{
    'update:filters': [filters: typeof props.filters]
  }>()

  const getCilindrataBucket = (value: number) => {
    if (value <= 80) return 50
    if (value <= 170) return 125
    if (value <= 300) return 300
    if (value <= 500) return 500
    if (value <= 650) return 650
    if (value <= 800) return 800
    if (value <= 1000) return 1000
    if (value <= 1300) return 1300
    return 1400
  }

  const getCilindrataLabel = (value: number) => {
    switch (value) {
      case 50:
        return '50 cc'
      case 125:
        return '125 cc'
      case 300:
        return '250-300 cc'
      case 500:
        return '400-500 cc'
      case 650:
        return '600-650 cc'
      case 800:
        return '700-800 cc'
      case 1000:
        return '900-1000 cc'
      case 1300:
        return '1100-1300 cc'
      case 1400:
        return '1400+ cc'
      default:
        return `${value} cc`
    }
  }

  const groupedCilindrate = computed(() => {
    const items = Array.isArray(props.stats?.cilindrate) ? props.stats.cilindrate : []
    const map = new Map<number, number>()
    items.forEach(cil => {
      const rawValue = Number(cil.value)
      if (!Number.isFinite(rawValue)) return
      const bucket = getCilindrataBucket(rawValue)
      map.set(bucket, (map.get(bucket) || 0) + (cil.count || 0))
    })
    return Array.from(map.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value - b.value)
  })

  const provinceOptions = computed(() => {
    const items = Array.isArray(props.stats?.provincie) ? props.stats.provincie : []
    const selected = normalizeName(localFilters.provincia)
    return buildOptions(items, selected)
  })

  // Crea una copia locale dei filtri per il v-model
  const localFilters = reactive({ ...props.filters })

  const normalizeName = (value: unknown) => (value || '').toString().trim()

  const buildOptions = (items: { name: string; count: number }[], selected: string) => {
    const map = new Map<string, { name: string; count: number }>()
    items.forEach((item) => {
      const name = normalizeName(item?.name)
      if (!name) return
      const count = Number(item?.count) || 0
      if (!map.has(name)) {
        map.set(name, { name, count })
      } else {
        const existing = map.get(name)
        if (existing) existing.count += count
      }
    })
    if (selected && !map.has(selected)) {
      map.set(selected, { name: selected, count: 0 })
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }

  const categoriaOptions = computed(() => {
    const items = Array.isArray(props.stats?.categorie) ? props.stats.categorie : []
    const selected = normalizeName(localFilters.categoria)
    return buildOptions(items, selected)
  })

  const marcaOptions = computed(() => {
    const items = Array.isArray(props.stats?.marche) ? props.stats.marche : []
    const selected = normalizeName(localFilters.marca)
    return buildOptions(items, selected)
  })

  const modelloOptions = computed(() => {
    const items = Array.isArray(props.stats?.modelli) ? props.stats.modelli : []
    const selected = normalizeName(localFilters.modello)
    return buildOptions(items, selected)
  })

  const allestimentoOptions = computed(() => {
    const items = Array.isArray(props.stats?.allestimenti) ? props.stats.allestimenti : []
    const selected = normalizeName(localFilters.allestimento)
    return buildOptions(items, selected)
  })

  const cilindrataOptions = computed(() => {
    const map = new Map<number, number>()
    groupedCilindrate.value.forEach((item) => {
      if (typeof item?.value !== 'number') return
      map.set(item.value, (map.get(item.value) || 0) + (item.count || 0))
    })
    const selectedRaw = localFilters.cilindrata
    const selectedValue = selectedRaw !== '' && selectedRaw != null ? Number(selectedRaw) : null
    if (selectedValue && !map.has(selectedValue)) {
      map.set(selectedValue, 0)
    }
    return Array.from(map.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value - b.value)
  })

  let lastEmitted = ''
  const allowedFilterKeys = ['categoria', 'cilindrata', 'marca', 'modello', 'allestimento', 'provincia']

  const clearProvincia = () => {
    localFilters.provincia = ''
    lastEmitted = ''
    emit('update:filters', { ...toRaw(localFilters), provincia: '' })
  }

  // Emetti l'evento quando i filtri locali cambiano
  watch(localFilters, (newFilters) => {
    const raw = { ...toRaw(newFilters) }
    const normalized = {}
    for (const key of allowedFilterKeys) {
      if (raw[key] === undefined || raw[key] === null) continue
      const value = typeof raw[key] === 'string' ? raw[key].trim() : raw[key]
      normalized[key] = value
    }
    const snapshot = JSON.stringify(normalized)
    if (snapshot === lastEmitted) return
    lastEmitted = snapshot
    emit('update:filters', normalized)
  }, { deep: true })

  // Sincronizza i filtri locali quando cambiano le props
  watch(() => props.filters, (newFilters) => {
    Object.assign(localFilters, newFilters)
  }, { deep: true })

  // Evita reset automatici della provincia: il valore selezionato resta valido

  // Computed per verificare se ci sono filtri attivi
  const hasActiveFilters = computed(() => {
    return !!(
      localFilters.provincia ||
      localFilters.categoria ||
      localFilters.cilindrata ||
      localFilters.marca ||
      localFilters.modello ||
      localFilters.allestimento
    )
  })
  </script>
  
  
  