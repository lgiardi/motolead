<template>
  <div :class="{ 'pb-24': showCompareBar }">
    <NuxtPage />
    <CompareBar />
  </div>
</template>

<script setup lang="ts">
const { compareIds } = useCompareMotos()
const showCompareBar = computed(() => (compareIds.value?.length ?? 0) >= 2)
</script>
