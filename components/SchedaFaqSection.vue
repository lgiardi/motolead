<template>
  <section
    v-if="items.length"
    class="mt-10 pt-8 border-t border-slate-200"
    aria-labelledby="scheda-faq-heading"
  >
    <h2 id="scheda-faq-heading" class="font-app text-xl font-extrabold text-slate-900 tracking-tight mb-4">
      Domande frequenti
    </h2>
    <p class="text-[13px] text-slate-500 mb-5 leading-relaxed">
      Risposte rapide su prezzi, disponibilità e acquisto{{ titoloBreve ? ` della ${titoloBreve}` : '' }}.
    </p>

    <div class="space-y-2">
      <details
        v-for="it in items"
        :key="it.id"
        class="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)] open:shadow-md transition-shadow"
      >
        <summary
          class="cursor-pointer list-none px-4 py-3.5 md:px-5 md:py-4 flex flex-col gap-1.5 select-none hover:bg-slate-50/80 transition-colors [&::-webkit-details-marker]:hidden"
        >
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-tight">
            {{ it.badge }}
          </span>
          <span class="flex items-start justify-between gap-3 text-left">
            <span class="text-[15px] md:text-[16px] font-bold text-slate-900 leading-snug pr-2">
              {{ it.question }}
            </span>
            <span
              class="shrink-0 mt-0.5 w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 group-open:rotate-180 transition-transform duration-200"
              aria-hidden="true"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </span>
          </span>
        </summary>
        <div class="px-4 pb-4 md:px-5 md:pb-5 pt-0 border-t border-slate-100">
          <p class="text-[13px] md:text-[14px] text-slate-600 leading-relaxed pt-3">
            {{ it.answer }}
          </p>
        </div>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { SchedaFaqItem } from '~/utils/schedaFaq'

defineProps<{
  items: SchedaFaqItem[]
  /** es. "Honda SH125i" per intro */
  titoloBreve?: string
}>()
</script>
