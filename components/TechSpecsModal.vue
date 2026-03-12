<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" @click.self="$emit('close')">
    <div class="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
      <div class="sticky top-0 bg-gradient-to-r from-gray-800 to-gray-900 p-6 text-white flex justify-between items-center">
        <div>
          <h2 class="text-2xl font-bold mb-1 flex items-center gap-2">
            <svg class="w-6 h-6 text-[#90c149]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
            Scheda Tecnica Completa
          </h2>
          <p class="text-lg opacity-90">{{ moto.marca }} {{ moto.modello }}</p>
        </div>
        <button @click="$emit('close')" class="text-gray-400 hover:text-white">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>
      <div class="p-6">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Motore</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Cilindrata</div><div class="text-sm font-bold text-gray-900">{{ moto.cilindrata || 'N/A' }} cc</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Potenza</div><div class="text-sm font-bold text-gray-900">{{ moto.potenza || 'N/A' }} CV</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Alimentazione</div><div class="text-sm font-bold text-gray-900">{{ moto.alimentazione || 'N/A' }}</div></div>
            </div>
          </div>
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Trasmissione</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Tipo</div><div class="text-sm font-bold text-gray-900">{{ moto.trasmissione || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Rapporti</div><div class="text-sm font-bold text-gray-900">{{ moto.rapporti || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Frizione</div><div class="text-sm font-bold text-gray-900">{{ moto.frizione || 'N/A' }}</div></div>
            </div>
          </div>
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Dimensioni</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Peso a secco</div><div class="text-sm font-bold text-gray-900">{{ moto.pesoASecco || 'N/A' }} kg</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Lunghezza</div><div class="text-sm font-bold text-gray-900"><span v-if="moto.lunghezza">{{ moto.lunghezza < 10 ? Math.round(moto.lunghezza * 1000) : Math.round(moto.lunghezza) }} mm</span><span v-else>N/A</span></div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Altezza</div><div class="text-sm font-bold text-gray-900"><span v-if="moto.altezza">{{ moto.altezza < 10 ? Math.round(moto.altezza * 1000) : Math.round(moto.altezza) }} mm</span><span v-else>N/A</span></div></div>
            </div>
          </div>
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Freni</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Anteriore</div><div class="text-sm font-bold text-gray-900">{{ moto.frenoAnteriore || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Posteriore</div><div class="text-sm font-bold text-gray-900">{{ moto.frenoPosteriore || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">ABS</div><div class="text-sm font-bold text-gray-900">{{ moto.abs || 'N/A' }}</div></div>
            </div>
          </div>
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Ruote</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Anteriore</div><div class="text-sm font-bold text-gray-900">{{ moto.ruotaAnteriore || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Posteriore</div><div class="text-sm font-bold text-gray-900">{{ moto.ruotaPosteriore || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Tipo</div><div class="text-sm font-bold text-gray-900">{{ moto.tipoRuote || 'N/A' }}</div></div>
            </div>
          </div>
          <div class="space-y-2">
            <h3 class="text-lg font-bold text-gray-900 mb-2">Altro</h3>
            <div class="space-y-2">
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Colore</div><div class="text-sm font-bold text-gray-900">{{ moto.colore || 'N/A' }}</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Serbatoio</div><div class="text-sm font-bold text-gray-900">{{ moto.capacitaSerbatoio || 'N/A' }} L</div></div>
              <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-600 mb-1">Consumo</div><div class="text-sm font-bold text-gray-900">{{ moto.consumo || 'N/A' }} L/100km</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  moto: {
    marca: string
    modello: string
    cilindrata?: number
    potenza?: number
    alimentazione?: string
    trasmissione?: string
    rapporti?: string
    frizione?: string
    pesoASecco?: number
    lunghezza?: number
    altezza?: number
    frenoAnteriore?: string
    frenoPosteriore?: string
    abs?: string
    ruotaAnteriore?: string
    ruotaPosteriore?: string
    tipoRuote?: string
    colore?: string
    capacitaSerbatoio?: number
    consumo?: number
  }
}>()
defineEmits(['close'])
</script>
