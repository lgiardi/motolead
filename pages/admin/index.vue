<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <h1 class="text-xl font-bold text-gray-900">Area Superadmin</h1>
      <NuxtLink to="/" class="text-sm text-gray-600 hover:text-gray-900">Torna al sito</NuxtLink>
    </header>

    <main class="max-w-6xl mx-auto px-4 py-6">
      <!-- Tab -->
      <nav class="flex gap-2 border-b border-gray-200 mb-6">
        <button
          v-for="t in tabs"
          :key="t.id"
          :class="[activeTab === t.id ? 'border-[#90c149] text-[#90c149]' : 'border-transparent text-gray-600 hover:text-gray-900']"
          class="px-4 py-2 border-b-2 font-medium text-sm transition-colors"
          @click="activeTab = t.id"
        >
          {{ t.label }}
        </button>
      </nav>

      <div v-if="!authToken" class="text-center py-12 text-gray-500">
        Caricamento sessione...
      </div>

      <template v-else>
        <AdminMarcheSection v-show="activeTab === 'marche'" :token="authToken" />
        <AdminMotoSection v-show="activeTab === 'moto'" :token="authToken" />
        <AdminConcessionariSection v-show="activeTab === 'concessionari'" :token="authToken" />
        <AdminLeadSection v-show="activeTab === 'lead'" :token="authToken" />
        <AdminResetDataentrySection v-show="activeTab === 'reset'" :token="authToken" />
      </template>
    </main>
  </div>
</template>

<script setup>
definePageMeta({ middleware: ['admin-superadmin'] })

const supabase = useSupabaseClient()
const authToken = ref(null)

const tabs = [
  { id: 'marche', label: 'Marche' },
  { id: 'moto', label: 'Moto' },
  { id: 'concessionari', label: 'Concessionari' },
  { id: 'lead', label: 'Lead' },
  { id: 'reset', label: 'Reset dataentry' }
]
const activeTab = ref('marche')

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  authToken.value = session?.access_token ?? null
})

</script>
