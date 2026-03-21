<template>
  <span class="app-logo-wrap">
    <img
      src="/motolead.svg"
      alt="MotoLead"
      class="app-logo"
      :class="{ 'app-logo--invert': invert }"
      @error="$event.target.style.display='none'"
    >
  </span>
</template>

<script setup>
defineProps({
  invert: { type: Boolean, default: false }
})
</script>

<style scoped>
.app-logo-wrap {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  line-height: 0;
}

.app-logo {
  display: block;
  width: 140px;
  height: auto;
  object-fit: contain;
  object-position: left center;
}

@media (max-width: 640px) {
  .app-logo {
    width: 140px;
    height: 40px;
  }
}

.app-logo--invert {
  filter: brightness(0) invert(1);
}
</style>
