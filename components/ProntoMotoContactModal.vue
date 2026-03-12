<template>
  <div v-if="isOpen" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" @click.self="$emit('close')">
    <div class="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center p-6 border-b sticky top-0 bg-white">
        <h2 class="text-xl font-semibold text-gray-900">Richiedi informazioni a ProntoMoto</h2>
        <button @click="$emit('close')" class="text-gray-400 hover:text-gray-600">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      <form @submit.prevent="submitForm" class="p-6 space-y-5">
        <div v-if="moto" class="bg-gray-50 rounded-lg p-4">
          <h3 class="font-semibold text-gray-900">{{ moto.marca }} {{ moto.modello }}</h3>
          <p v-if="moto.categoria || moto.cilindrata" class="text-sm text-gray-600">
            {{ [moto.categoria, moto.cilindrata ? `${moto.cilindrata} cc` : ''].filter(Boolean).join(' · ') }}
          </p>
          <p v-if="moto.prezzo" class="text-lg font-bold text-gray-900">€ {{ moto.prezzo.toLocaleString('it-IT') }}</p>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
          <input
            v-model="form.nome"
            type="text"
            required
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
            placeholder="Il tuo nome"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email *</label>
          <input
            v-model="form.email"
            type="email"
            required
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
            placeholder="la.tua@email.com"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Telefono *</label>
          <input
            v-model="form.telefono"
            type="tel"
            required
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#90c149] focus:border-transparent"
            placeholder="+39 123 456 7890"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Quanto sei interessato all'acquisto di questa moto? *</label>
          <div class="space-y-2">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.interesse" type="radio" value="solo_informativo" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Solo informativo</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.interesse" type="radio" value="interessato" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Interessato</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.interesse" type="radio" value="molto_interessato" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Molto interessato</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.interesse" type="radio" value="pronto_acquistare" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Pronto ad acquistare</span>
            </label>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Entro quando ti serve? *</label>
          <div class="space-y-2">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.quando_ti_serve" type="radio" value="subito" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Subito / Pronta consegna</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.quando_ti_serve" type="radio" value="1_3_mesi" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>1-3 mesi</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.quando_ti_serve" type="radio" value="3_6_mesi" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>3-6 mesi</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.quando_ti_serve" type="radio" value="oltre_6_mesi" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Oltre 6 mesi</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.quando_ti_serve" type="radio" value="solo_informativo" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Solo informativo, nessuna urgenza</span>
            </label>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Preferenza disponibilità</label>
          <div class="space-y-2">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.preferenza_disponibilita" type="radio" value="pronta_consegna" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Preferisco pronta consegna</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.preferenza_disponibilita" type="radio" value="su_ordinazione" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Preferisco su ordinazione</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.preferenza_disponibilita" type="radio" value="nessuna" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Nessuna preferenza</span>
            </label>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Ti interessa un test ride?</label>
          <div class="space-y-2">
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.test_ride" type="radio" value="si" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>Sì</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer">
              <input v-model="form.test_ride" type="radio" value="no" class="text-[#90c149] focus:ring-[#90c149]" />
              <span>No</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Annulla
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="px-6 py-2 bg-[#90c149] text-white rounded-lg hover:bg-[#7ba83a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="loading" class="flex items-center">
              <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Invio...
            </span>
            <span v-else>Invia richiesta</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  isOpen: boolean
  moto: { id?: string; _id?: string; marca: string; modello: string; categoria?: string; cilindrata?: number; prezzo?: number } | null
}>()

const emit = defineEmits(['close', 'sent'])

const loading = ref(false)
const form = ref({
  nome: '',
  email: '',
  telefono: '',
  interesse: '',
  quando_ti_serve: '',
  preferenza_disponibilita: '',
  test_ride: ''
})

const submitForm = async () => {
  if (!props.moto) return
  if (!form.value.interesse || !form.value.quando_ti_serve) {
    alert('Seleziona livello di interesse e entro quando ti serve.')
    return
  }
  try {
    loading.value = true
    const motoId = props.moto.id || props.moto._id
    const body = {
      motoId: motoId || null,
      motoMarca: props.moto.marca,
      motoModello: props.moto.modello,
      concessionarioId: null,
      nomeCliente: form.value.nome,
      emailCliente: form.value.email,
      telefonoCliente: form.value.telefono || null,
      messaggio: null,
      tipoRichiesta: 'moto_nuova',
      fonte: 'prontomoto_broker',
      interesse: form.value.interesse || null,
      quando_ti_serve: form.value.quando_ti_serve || null,
      preferenza_disponibilita: form.value.preferenza_disponibilita || null,
      test_ride: form.value.test_ride || null
    }

    const response = await $fetch('/api/lead/create', {
      method: 'POST',
      body
    })

    if (response?.success) {
      form.value = { nome: '', email: '', telefono: '', interesse: '', quando_ti_serve: '', preferenza_disponibilita: '', test_ride: '' }
      emit('sent')
      emit('close')
      alert('Richiesta inviata con successo! ProntoMoto ti contatterà al più presto.')
    } else {
      throw new Error(response?.message || 'Errore invio')
    }
  } catch (error: any) {
    const msg = error?.data?.message || error?.message || 'Errore nell\'invio della richiesta'
    alert(msg)
  } finally {
    loading.value = false
  }
}
</script>
