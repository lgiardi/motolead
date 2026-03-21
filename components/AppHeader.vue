<template>
  <header class="bg-white shadow-sm border-b border-gray-200">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center h-16">
        <!-- Logo -->
        <div class="flex items-center">
          <NuxtLink to="/" class="flex items-center">
            <AppLogo />
          </NuxtLink>
        </div>

        <!-- Nav: stesso stile per dealer e user; admin ha titolo -->
        <nav v-if="variant === 'admin'" class="flex items-center space-x-6">
          <h1 class="text-xl font-bold text-gray-900">Area Superadmin</h1>
        </nav>
        <nav v-else-if="variant === 'user'" class="flex items-center space-x-6">
          <NuxtLink to="/dashboard" class="text-gray-600 hover:text-gray-900 text-sm font-medium">
            Dashboard
          </NuxtLink>
          <NuxtLink to="/favorites" class="text-gray-600 hover:text-gray-900 text-sm font-medium">
            Preferiti
          </NuxtLink>
          <NuxtLink to="/conversazioni" class="text-gray-600 hover:text-gray-900 text-sm font-medium">
            Conversazioni
          </NuxtLink>
        </nav>

        <!-- Destra: menu utente (dealer/user) oppure link Torna al sito (admin) -->
        <div class="flex items-center space-x-4">
          <template v-if="variant === 'admin'">
            <NuxtLink to="/" class="text-sm text-gray-600 hover:text-gray-900">Torna al sito</NuxtLink>
          </template>
          <template v-else>
            <UserMenuDropdown />
          </template>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
const props = defineProps({
  variant: { type: String, default: 'dealer' } // 'admin' | 'dealer' | 'user'
})
</script>
