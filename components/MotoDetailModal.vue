<template>
  <!-- Quando non è aperto, non deve alterare layout o DOM -->
  <slot v-if="!open" />

  <!-- Modal fullscreen -->
  <div v-else class="fixed inset-0 z-[9999]">
    <!-- Overlay -->
    <div class="absolute inset-0 bg-black/50" @click.self="emitClose">
      <!-- Container -->
      <div class="absolute inset-0 bg-white overflow-y-auto">
        <!-- Header -->
        <div class="sticky top-0 bg-white border-b border-gray-200 z-10 flex items-center justify-between px-4 py-3 shadow-sm">
          <h2 class="text-lg font-semibold text-gray-900 truncate flex items-center gap-2">
            <img
              v-if="logoUrl"
              :src="logoUrl"
              alt="Logo marca"
              class="h-8 md:h-10 w-auto object-contain"
              loading="eager"
              decoding="async"
            />
            {{ title || 'Dettaglio moto' }}
          </h2>
          <button
            type="button"
            class="text-gray-400 hover:text-gray-600 transition-colors p-2"
            aria-label="Chiudi"
            @click="emitClose"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Contenuto -->
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'

const props = defineProps<{
  open: boolean
  title?: string
  logoUrl?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const emitClose = () => {
  emit('close')
}

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emitClose()
}

const addListener = () => {
  if (typeof window === 'undefined') return
  window.addEventListener('keydown', onKeyDown)
}

const removeListener = () => {
  if (typeof window === 'undefined') return
  window.removeEventListener('keydown', onKeyDown)
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) addListener()
    else removeListener()
  },
  { immediate: true }
)

onMounted(() => {
  if (props.open) addListener()
})

onUnmounted(() => {
  removeListener()
})
</script>


