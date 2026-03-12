<template>
  <div v-if="totalPages > 1" class="flex justify-center mt-8">
    <nav class="flex items-center space-x-2">
      <button 
        @click="emit('go-to-page', currentPage - 1)"
        :disabled="currentPage === 1"
        class="px-3 py-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
        </svg>
      </button>
      
      <button 
        v-for="page in visiblePages" 
        :key="page"
        @click="page !== '...' && emit('go-to-page', page)"
        :disabled="page === '...'"
        :class="[
          'px-3 py-2 rounded-lg text-sm font-medium',
          page === currentPage 
            ? 'bg-[#90c149] text-white' 
            : page === '...'
            ? 'text-gray-400 cursor-default'
            : 'text-gray-700 hover:bg-gray-100'
        ]"
      >
        {{ page }}
      </button>
      
      <button 
        @click="emit('go-to-page', currentPage + 1)"
        :disabled="currentPage === totalPages"
        class="px-3 py-2 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  currentPage: number
  totalPages: number
  visiblePages: Array<number | string>
}>()

const emit = defineEmits<{
  'go-to-page': [page: number]
}>()
</script>
