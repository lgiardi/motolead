<template>
  <div v-if="user" class="relative inline-block" @mouseenter="open = true" @mouseleave="open = false">
    <button
      type="button"
      :class="triggerClass"
      class="inline-flex items-center gap-1 transition-colors"
    >
      <span>{{ isSuperadmin ? '🔐' : userType === 'concessionario' ? '🏪' : '👤' }}</span>
      <span>Ciao, {{ displayName }}</span>
      <svg :class="props.variant === 'compact' ? 'w-3 h-3' : 'w-4 h-4'" class="shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
      </svg>
    </button>

    <div
      v-if="open"
      :class="[dropdownPanelClass, props.dropdownAlign === 'right' ? 'right-0' : 'left-0']"
      class="absolute top-full pt-1 z-50"
    >
      <div class="bg-white rounded-lg shadow-lg border border-gray-200 py-1">
        <div :class="itemClass" class="px-4 py-2 text-gray-500 border-b border-gray-100">
          Ciao, {{ displayName }}
          <div class="text-[#90c149] font-medium">
            <template v-if="isSuperadmin">🔐 Amministratore</template>
            <template v-else>{{ userType === 'concessionario' ? '🏪 Concessionario' : '👤 Cliente' }}</template>
          </div>
        </div>

        <!-- Superadmin: solo area admin + logout -->
        <template v-if="isSuperadmin">
          <NuxtLink to="/admin" :class="itemClass" class="block" @click="close">⚙️ Pannello admin</NuxtLink>
          <div class="border-t border-gray-100 my-1"/>
          <button type="button" :class="itemClass" class="block w-full text-left text-red-600 hover:bg-red-50" @click="handleLogout">
            🚪 Logout
          </button>
        </template>

        <!-- Menu Cliente -->
        <template v-else-if="userType === 'cliente'">
          <NuxtLink to="/dashboard" :class="itemClass" class="block" @click="close">📊 Dashboard</NuxtLink>
          <NuxtLink to="/favorites" :class="itemClass" class="block" @click="close">❤️ Preferiti</NuxtLink>
          <NuxtLink to="/conversazioni" :class="itemClass" class="block" @click="close">💬 Conversazioni</NuxtLink>
          <NuxtLink to="/appuntamenti" :class="itemClass" class="block" @click="close">📅 Appuntamenti</NuxtLink>
        </template>

        <!-- Menu Concessionario (solo voci dealer, niente area privati) -->
        <template v-else-if="userType === 'concessionario'">
          <NuxtLink to="/dealer/dashboard" :class="itemClass" class="block" @click="close">📊 Dashboard</NuxtLink>
          <NuxtLink to="/dealer/gestisci-moto" :class="itemClass" class="block" @click="close">🏍️ Gestione Moto</NuxtLink>
          <NuxtLink to="/dealer/aggiungi-moto" :class="itemClass" class="block" @click="close">➕ Aggiungi Moto</NuxtLink>
          <NuxtLink to="/dealer/moto-usate" :class="itemClass" class="block" @click="close">📋 Moto usate</NuxtLink>
          <NuxtLink to="/dealer/lead" :class="itemClass" class="block" @click="close">📞 Lead</NuxtLink>
          <NuxtLink to="/dealer/conversazioni" :class="itemClass" class="block" @click="close">💬 Conversazioni</NuxtLink>
          <NuxtLink to="/dealer/appuntamenti" :class="itemClass" class="block" @click="close">📅 Appuntamenti</NuxtLink>
          <NuxtLink to="/dealer/servizi" :class="itemClass" class="block" @click="close">🔧 Servizi</NuxtLink>
          <NuxtLink to="/dealer/profilo" :class="itemClass" class="block" @click="close">👤 Profilo</NuxtLink>
          <NuxtLink to="/dealer/impostazioni-negozio" :class="itemClass" class="block" @click="close">⚙️ Impostazioni</NuxtLink>
          <div class="border-t border-gray-100 my-1"/>
          <button type="button" :class="itemClass" class="block w-full text-left text-red-600 hover:bg-red-50" @click="handleLogout">
            🚪 Logout
          </button>
        </template>

        <!-- Account privato: link area utente + logout -->
        <template v-if="!isSuperadmin && userType === 'cliente'">
          <div class="border-t border-gray-100 my-1"/>
          <NuxtLink to="/profile" :class="itemClass" class="block" @click="close">👤 Profilo</NuxtLink>
          <NuxtLink to="/impostazioni" :class="itemClass" class="block" @click="close">⚙️ Impostazioni</NuxtLink>
          <button type="button" :class="itemClass" class="block w-full text-left text-red-600 hover:bg-red-50" @click="handleLogout">
            🚪 Logout
          </button>
        </template>

        <!-- Tipo utente ancora in caricamento: solo logout -->
        <template v-if="!isSuperadmin && loading && !userType">
          <div class="border-t border-gray-100 my-1"/>
          <button type="button" :class="itemClass" class="block w-full text-left text-red-600 hover:bg-red-50" @click="handleLogout">
            🚪 Logout
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'default' },
  dropdownAlign: { type: String, default: 'right' }
})

const user = useSupabaseUser()
const supabase = useSupabaseClient()
const { userType, userData, loading } = useUserType()
const open = ref(false)
const isSuperadmin = ref(false)

async function checkSuperadmin () {
  if (!user.value) {
    isSuperadmin.value = false
    return
  }
  try {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) {
      isSuperadmin.value = false
      return
    }
    const res = await $fetch('/api/admin/me', {
      headers: { Authorization: 'Bearer ' + token }
    }).catch((err) => {
      if (err?.statusCode === 401 || err?.statusCode === 403 || err?.statusCode === 503) return null
      throw err
    })
    isSuperadmin.value = !!(res && res.ok)
  } catch {
    isSuperadmin.value = false
  }
}

watch(user, checkSuperadmin, { immediate: true })

const displayName = computed(() => {
  if (userData.value?.nome) return userData.value.nome
  if (user.value?.user_metadata?.nome) return user.value.user_metadata.nome
  if (user.value?.email) return user.value.email.split('@')[0]
  return 'Utente'
})

const triggerClass = computed(() =>
  props.variant === 'compact'
    ? 'text-slate-700 hover:text-slate-900 font-semibold text-[11px] px-0 py-0'
    : 'text-gray-700 hover:text-[#90c149] px-3 py-2 text-sm font-medium'
)

const dropdownPanelClass = computed(() =>
  props.variant === 'compact' ? 'w-52 z-[200]' : 'w-56'
)

const itemClass = computed(() =>
  props.variant === 'compact'
    ? 'px-3 py-2 text-slate-700 hover:bg-slate-50 text-[11px]'
    : 'px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors'
)

const close = () => { open.value = false }

const handleLogout = async () => {
  const { signOut } = useSupabase()
  await signOut()
  open.value = false
  await navigateTo('/')
}

watch(() => useRoute().path, close)
</script>
