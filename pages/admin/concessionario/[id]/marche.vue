<script setup>
definePageMeta({ middleware: ['admin-superadmin'] })

const route = useRoute()
const id = String(route.params.id || '')
await navigateTo(`/admin/concessionario/${id}`, { replace: true })
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center text-gray-500 text-sm">
    Reindirizzamento…
  </div>
</template>
