<template>
  <Transition name="slide-up">
    <div
      v-if="compareIds.length >= 2"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 px-6 py-4 bg-gray-900 text-white rounded-2xl shadow-xl"
    >
      <span class="font-medium">{{ compareIds.length }} moto selezionate</span>
      <button
        class="bg-[#90c149] text-white px-5 py-2 rounded-xl font-semibold hover:bg-[#7aa83f] transition-colors"
        @click="goToCompare"
      >
        Confronta
      </button>
      <button
        class="px-4 py-2 rounded-xl font-medium text-gray-300 hover:text-white hover:bg-gray-700 transition-colors"
        @click="clearCompare"
      >
        Rimuovi
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { compareIds, clearCompare, getCompareIds } = useCompareMotos()
const router = useRouter()

const goToCompare = () => {
  const ids = getCompareIds()
  if (ids.length < 2) return
  const params = ids.map((id, i) => `id${i + 1}=${encodeURIComponent(id)}`).join('&')
  router.push(`/confronta?${params}`)
}
</script>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
}
</style>
