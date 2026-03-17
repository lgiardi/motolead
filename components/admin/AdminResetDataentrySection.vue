<template>
  <div class="space-y-4">
    <div class="bg-amber-50 border border-amber-200 rounded-lg p-4">
      <p class="text-amber-800 font-medium">Azzera dataentry</p>
      <p class="text-sm text-amber-700 mt-1">
        Svuota le tabelle <strong>moto</strong>, <strong>moto_concessionari</strong>, <strong>concessionari</strong>
        e elimina gli account auth dei concessionari. Azione irreversibile.
      </p>
      <button
        type="button"
        :disabled="loading"
        class="mt-3 px-4 py-2 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
        @click="confirmReset"
      >
        {{ loading ? 'In corso...' : 'Azzera dataentry' }}
      </button>
    </div>
    <p v-if="message" :class="messageOk ? 'text-green-600' : 'text-red-600'" class="text-sm">
      {{ message }}
    </p>
  </div>
</template>

<script setup>
const props = defineProps({ token: { type: String, default: '' } })
const loading = ref(false)
const message = ref('')
const messageOk = ref(false)

const confirmReset = () => {
  if (!props.token) {
    message.value = 'Sessione non disponibile. Effettua di nuovo l\'accesso.'
    messageOk.value = false
    return
  }
  if (!window.confirm('Sei sicuro di voler azzerare moto, moto_concessionari, concessionari e account concessionari? L\'operazione è irreversibile.')) {
    return
  }
  doReset()
}

const doReset = async () => {
  loading.value = true
  message.value = ''
  try {
    const res = await $fetch('/api/admin/reset-dataentry', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${props.token}`
      }
    })
    messageOk.value = true
    message.value = res?.message || 'Operazione completata.'
    if (res?.deletedAuthAccounts != null) {
      message.value += ` Account auth eliminati: ${res.deletedAuthAccounts}.`
    }
  } catch (e) {
    messageOk.value = false
    message.value = e?.data?.statusMessage || e?.message || 'Errore durante il reset.'
  } finally {
    loading.value = false
  }
}
</script>
