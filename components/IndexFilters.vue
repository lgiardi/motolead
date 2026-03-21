<template>
  <div ref="root" class="px-4 py-4">
    <MotoFilters 
      :filters="filters" 
      :stats="stats" 
      :loading-stats="loadingStats"
      @update:filters="(value) => emit('update:filters', value)"
      @reset="() => emit('reset')"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import MotoFilters from "@/components/MotoFilters.vue"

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
  reset: []
}>()

const root = ref<HTMLElement | null>(null)
defineExpose({ root })
</script>
