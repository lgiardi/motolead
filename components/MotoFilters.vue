<template>
    <div class="bg-white rounded-2xl shadow-md p-6 mb-10">
      <h2 class="text-xl font-semibold mb-4">Filtri Avanzati</h2>
      
      <!-- Badge filtri attivi -->
      <div v-if="hasActiveFilters" class="mb-4 flex flex-wrap gap-2 items-center">
        <span class="text-sm font-medium text-gray-700">Filtri attivi:</span>
        <span 
          v-if="localFilters.provincia"
          class="inline-flex items-center gap-1 px-3 py-1 bg-[#90c149] text-white rounded-full text-sm font-medium">
          Provincia: {{ localFilters.provincia }}
          <button 
            @click="localFilters.provincia = ''"
            class="ml-1 hover:bg-[#7aa83f] rounded-full p-0.5 transition-colors"
            aria-label="Rimuovi filtro provincia">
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
          Cilindrata: {{ localFilters.cilindrata }} cc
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
        <label class="block text-sm font-medium mb-1">Ricerca per Provincia</label>
        <select 
          v-model="localFilters.provincia" 
          :class="[
            'w-full p-2 border rounded-lg transition-colors',
            localFilters.provincia ? 'border-[#90c149] bg-green-50' : 'border-gray-300'
          ]">
          <option value="">Tutte le province ({{ stats?.provincia?.length || 0 }})</option>
          <option 
            v-for="provincia in (stats?.provincia || [])" 
            :key="provincia.name" 
            :value="provincia.name" 
            :disabled="provincia.count === 0">
            {{ provincia.name }} ({{ provincia.count }})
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
            <option v-for="cat in (stats?.categorie || [])" :key="cat.name" :value="cat.name">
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
              {{ loadingStats ? 'Caricamento...' : `Tutte le cilindrate (${stats?.cilindrate?.length || 0})` }}
            </option>
            <option 
              v-for="cil in (stats?.cilindrate || [])" 
              :key="cil.value" 
              :value="cil.value" 
              :disabled="cil.count === 0">
              {{ cil.value }} cc ({{ cil.count }})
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
              v-for="marca in (stats?.marche || [])" 
              :key="marca.name" 
              :value="marca.name" 
              :disabled="marca.count === 0">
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
              v-for="modello in (stats?.modelli || [])" 
              :key="modello.name" 
              :value="modello.name" 
              :disabled="modello.count === 0">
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
              v-for="all in (stats?.allestimenti || [])" 
              :key="all.name" 
              :value="all.name" 
              :disabled="all.count === 0">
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
  import { reactive, watch, computed } from 'vue'
  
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
      provincia: { name: string; count: number }[]
    }
    loadingStats?: boolean
  }>()

  const emit = defineEmits<{
    'update:filters': [filters: typeof props.filters]
  }>()

  // Crea una copia locale dei filtri per il v-model
  const localFilters = reactive({ ...props.filters })

  // Emetti l'evento quando i filtri locali cambiano
  watch(localFilters, (newFilters) => {
    console.log('🔄 MotoFilters: Filtri aggiornati:', newFilters)
    emit('update:filters', newFilters)
  }, { deep: true })

  // Sincronizza i filtri locali quando cambiano le props
  watch(() => props.filters, (newFilters) => {
    Object.assign(localFilters, newFilters)
  }, { deep: true })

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
  
  
  