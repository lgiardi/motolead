<template>
  <div class="flex items-center gap-0">
    <template v-for="(step, index) in steps" :key="step.id">
      <!-- Dot + label -->
      <div class="flex items-center gap-1.5">
        <!-- Dot -->
        <div
          class="w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors"
          :class="dotClass(step.id)"
        >
          <!-- Check per step completati -->
          <svg v-if="step.id < currentStep" viewBox="0 0 10 10" class="w-2.5 h-2.5" fill="none">
            <path d="M2 5.5L4 7.5L8 3" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <!-- Dot pieno per step corrente -->
          <div v-else-if="step.id === currentStep" class="w-2 h-2 rounded-full bg-white"></div>
        </div>
        <!-- Label -->
        <span
          class="text-[11px] whitespace-nowrap transition-colors"
          :class="labelClass(step.id)"
        >{{ step.label }}</span>
      </div>

      <!-- Linea connettore (non dopo l'ultimo) -->
      <div
        v-if="index < steps.length - 1"
        class="w-8 h-px mx-2 shrink-0 transition-colors"
        :class="step.id < currentStep ? 'bg-[#8abf44]' : 'bg-slate-200'"
      ></div>
    </template>
  </div>
</template>

<script setup>
const props = defineProps({
  currentStep: {
    type: Number,
    required: true,
    validator: (v) => [1, 2, 3].includes(v)
  }
})

const steps = [
  { id: 1, label: 'Cerca la moto' },
  { id: 2, label: 'Confronta offerte' },
  { id: 3, label: 'Richiedi preventivo' }
]

function dotClass(id) {
  if (id < props.currentStep) return 'bg-[#8abf44]'
  if (id === props.currentStep) return 'bg-[#8abf44]'
  return 'bg-slate-200'
}

function labelClass(id) {
  if (id < props.currentStep) return 'text-slate-500 font-normal'
  if (id === props.currentStep) return 'text-slate-800 font-bold'
  return 'text-slate-400 font-normal'
}
</script>
