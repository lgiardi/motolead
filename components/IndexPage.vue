<template>
  <div class="font-sans bg-prontoBg text-slate-900 antialiased min-h-screen flex flex-col">
    <!-- UTILITY BAR con logo - da lista.html -->
    <div class="w-full bg-slate-50 border-b border-slate-200 px-[1%]">
      <div class="flex items-center justify-between min-h-12 py-1 text-[11px] text-slate-500">
        <div class="flex items-center gap-4">
          <NuxtLink to="/" aria-label="Motodeep Home">
            <AppLogo />
          </NuxtLink>
          <span class="text-slate-300">|</span>
          <span>confronta offerte ufficiali su moto e scooter</span>
        </div>
        <div class="flex items-center gap-4">
          <NuxtLink to="/moto/usato/privati" class="hover:text-slate-900 hover:underline transition">Per i privati</NuxtLink>
          <NuxtLink to="/auth/register-dealer" class="hover:text-slate-900 hover:underline transition">Per i rivenditori</NuxtLink>
          <span class="text-slate-300">|</span>
          <NuxtLink to="/chi-siamo" class="hover:text-slate-900 hover:underline transition">Chi siamo</NuxtLink>
          <NuxtLink to="/contatti" class="hover:text-slate-900 hover:underline transition">Aiuto e contatti</NuxtLink>
          <span class="text-slate-300">|</span>
          <!-- Loggato: stesso menu a comparsa di tutte le pagine -->
          <UserMenuDropdown v-if="headerUser" variant="compact" dropdown-align="right" />
          <!-- Non loggato: Accedi e Registrati -->
          <template v-else>
            <NuxtLink to="/auth/login" class="hover:text-slate-900 hover:underline transition">Accedi</NuxtLink>
            <NuxtLink to="/auth/register" class="font-semibold text-slate-700 hover:text-slate-900 hover:underline transition">Registrati</NuxtLink>
          </template>
        </div>
      </div>
      <!-- Riga stepper funnel -->
      <div class="flex items-center justify-center h-8 border-t border-slate-100">
        <FunnelStepper :current-step="1" />
      </div>
    </div>

    <!-- FILTER BAR - Affina la ricerca (nascosta, sostituita dal wizard modal) -->
    <header ref="filtersSection" class="hidden bg-slate-50 border-b border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)] px-[1%] py-2">
      <div class="flex items-end gap-4 flex-wrap">
        <div class="flex flex-col flex-1 min-w-0">
          <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 px-1">Affina la ricerca</p>
          <div
            class="flex items-stretch h-12 bg-white border-2 border-slate-200 rounded-2xl shadow-sm transition-all"
          >
            <!-- Tipo (categoria) -->
            <div class="relative flex flex-col justify-center px-4 flex-1 min-w-0 hover:bg-slate-50 rounded-l-2xl transition-colors cursor-pointer" @click="toggleDd('tipo')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Tipo</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.categoria ? 'text-slate-800' : 'text-slate-400']">{{ filters.categoria || 'Scegli il tipo' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'tipo' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'tipo'" class="absolute top-[calc(100%+6px)] left-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] w-[680px] py-2">
                <div class="px-3 py-1.5 mx-2 mb-1 text-[12px] font-medium cursor-pointer rounded-lg hover:bg-slate-50 border-b border-slate-100 pb-2" :class="!filters.categoria ? 'text-prontoVerde font-semibold' : 'text-slate-500'" @click.stop="pickDd('categoria', '')">Tutti i tipi</div>
                <div class="grid px-2" style="grid-template-columns: repeat(5, 1fr); gap: 2px;">
                  <div v-for="c in categoriePerFiltro" :key="c.name"
                    class="px-3 py-2 text-[12px] font-medium cursor-pointer rounded-lg flex items-center justify-between gap-1"
                    :class="filters.categoria === c.name ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700 hover:bg-slate-50'"
                    @click.stop="pickDd('categoria', filters.categoria === c.name ? '' : c.name)">
                    <span class="leading-tight">{{ c.name }}</span>
                    <span v-if="filters.categoria === c.name" class="shrink-0 ml-1">
                      <svg class="w-3 h-3 text-prontoVerde" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </span>
                    <span v-else-if="c.count" class="text-slate-400 text-[10px] font-normal shrink-0 ml-1">{{ c.count }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="w-px bg-slate-200 self-stretch my-2 shrink-0"></div>
            <!-- Cilindrata -->
            <div class="relative flex flex-col justify-center px-4 flex-1 min-w-0 hover:bg-slate-50 transition-colors cursor-pointer" @click="toggleDd('cilindrata')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Cilindrata</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.cilindrata ? 'text-slate-800' : 'text-slate-400']">{{ cilindrataLabel || 'Quale cilindrata?' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'cilindrata' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'cilindrata'" class="absolute top-[calc(100%+6px)] left-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] min-w-[200px] py-1.5">
                <div class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="!filters.cilindrata ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('cilindrata', '')">Tutte</div>
                <div v-for="cil in stats.cilindrate" :key="cil.value"
                  class="px-4 py-2 text-[13px] font-medium cursor-pointer rounded-lg mx-1 flex items-center justify-between gap-2"
                  :class="String(filters.cilindrata) === String(cil.value) ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700 hover:bg-slate-50'"
                  @click.stop="pickDd('cilindrata', String(filters.cilindrata) === String(cil.value) ? '' : cil.value)">
                  <span>{{ formatCilindrata(cil.value) }}</span>
                  <svg v-if="String(filters.cilindrata) === String(cil.value)" class="w-3 h-3 text-prontoVerde shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                  <span v-else-if="cil.count" class="text-slate-400 text-[11px] font-normal shrink-0">{{ cil.count }}</span>
                </div>
              </div>
            </div>
            <div class="w-px bg-slate-200 self-stretch my-2 shrink-0"></div>
            <!-- Marca -->
            <div class="relative flex flex-col justify-center px-4 flex-1 min-w-0 hover:bg-slate-50 transition-colors cursor-pointer" @click="toggleDd('marca')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Marca</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.marca ? 'text-slate-800' : 'text-slate-400']">{{ filters.marca || 'Quale marca?' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'marca' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'marca'" class="absolute top-[calc(100%+6px)] left-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] min-w-[200px] py-1.5 max-h-72 overflow-y-auto">
                <div class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="!filters.marca ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('marca', '')">Tutte le marche</div>
                <div v-for="m in stats.marche" :key="m.name"
                  class="px-4 py-2 text-[13px] font-medium cursor-pointer rounded-lg mx-1 flex items-center justify-between gap-2"
                  :class="filters.marca === m.name ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700 hover:bg-slate-50'"
                  @click.stop="pickDd('marca', filters.marca === m.name ? '' : m.name)">
                  <span>{{ m.name }}</span>
                  <svg v-if="filters.marca === m.name" class="w-3 h-3 text-prontoVerde shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                  <span v-else-if="m.count" class="text-slate-400 text-[11px] font-normal shrink-0">{{ m.count }}</span>
                </div>
              </div>
            </div>
            <div class="w-px bg-slate-200 self-stretch my-2 shrink-0 hidden md:block"></div>
            <!-- Modello (si popola solo dopo Marca) -->
            <div :class="['relative hidden md:flex flex-col justify-center px-4 flex-1 min-w-0 transition-colors', filters.marca ? 'hover:bg-slate-50 cursor-pointer' : 'bg-slate-50 cursor-not-allowed opacity-75']" @click="filters.marca && toggleDd('modello')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Modello</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.modello ? 'text-slate-800' : 'text-slate-400']">{{ filters.marca ? (filters.modello || 'Quale modello?') : 'Seleziona prima la marca' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'modello' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'modello' && filters.marca" class="absolute top-[calc(100%+6px)] left-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] min-w-[200px] py-1.5 max-h-64 overflow-y-auto">
                <div class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="!filters.modello ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('modello', '')">Tutti i modelli</div>
                <div v-for="mod in stats.modelli" :key="mod.name" class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="filters.modello === mod.name ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('modello', mod.name)">{{ mod.name }} <span v-if="mod.count" class="text-slate-400 text-[11px]">({{ mod.count }})</span></div>
              </div>
            </div>
            <div class="w-px bg-slate-200 self-stretch my-2 shrink-0 hidden md:block"></div>
            <!-- Allestimento (si popola solo dopo Modello) -->
            <div :class="['relative hidden lg:flex flex-col justify-center px-4 flex-1 min-w-0 rounded-r-2xl transition-colors', filters.modello ? 'hover:bg-slate-50 cursor-pointer' : 'bg-slate-50 cursor-not-allowed opacity-75']" @click="filters.modello && toggleDd('allestimento')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Allestimento</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.allestimento ? 'text-slate-800' : 'text-slate-400']">{{ filters.modello ? (filters.allestimento || 'Quale allestimento?') : 'Seleziona prima il modello' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'allestimento' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'allestimento' && filters.modello" class="absolute top-[calc(100%+6px)] right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] min-w-[200px] py-1.5 max-h-64 overflow-y-auto">
                <div class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="!filters.allestimento ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('allestimento', '')">Tutti</div>
                <div v-for="a in stats.allestimenti" :key="a.name" class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="filters.allestimento === a.name ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('allestimento', a.name)">{{ a.name }} <span v-if="a.count" class="text-slate-400 text-[11px]">({{ a.count }})</span></div>
              </div>
            </div>
          </div>
        </div>
        <!-- Dove -->
        <div class="flex flex-col shrink-0">
          <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 px-1">Dove la vuoi?</p>
          <div class="flex items-stretch h-12 bg-slate-50 border-2 border-slate-200 rounded-2xl shadow-sm transition-all">
            <div class="relative flex flex-col justify-center px-4 w-[148px] hover:bg-slate-100 rounded-l-2xl transition-colors cursor-pointer" @click="toggleDd('provincia')">
              <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5">Provincia</span>
              <div class="flex items-center justify-between gap-1">
                <span :class="['text-sm font-semibold truncate', filters.provincia ? 'text-slate-800' : 'text-slate-400']">{{ filters.provincia || 'Quale provincia?' }}</span>
                <svg class="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" :class="{ 'rotate-180': openDd === 'provincia' }" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
              </div>
              <div v-show="openDd === 'provincia'" class="absolute top-[calc(100%+6px)] right-0 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] min-w-[180px] py-1.5 max-h-60 overflow-y-auto">
                <div class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="!filters.provincia ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('provincia', '')">Tutta Italia</div>
                <div v-for="cit in stats.provincie" :key="cit.name" class="px-4 py-2.5 text-[13px] font-medium cursor-pointer rounded-lg mx-1 hover:bg-slate-50" :class="filters.provincia === cit.name ? 'bg-[rgba(138,191,68,0.12)] text-prontoVerde font-semibold' : 'text-slate-700'" @click.stop="pickDd('provincia', cit.name)">{{ cit.name }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="flex flex-col shrink-0">
          <p class="text-[9px] font-bold text-transparent uppercase tracking-widest mb-1.5 px-1 select-none">cerca</p>
          <button type="button" class="btn-cta h-12 px-6 bg-prontoVerde text-white font-bold text-[13px] hover:bg-[#7ab038] flex items-center gap-2 whitespace-nowrap rounded-2xl transition-colors active:scale-[0.98] shadow-sm" @click="applyFilters">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            Cerca offerte
          </button>
        </div>
      </div>
    </header>

    <!-- Hero CTA + filtri attivi -->
    <div class="bg-white border-b border-slate-200 px-[1%] py-3">
      <div class="max-w-5xl mx-auto flex flex-wrap items-center gap-3">
        <!-- Bottone apri wizard (a sinistra) -->
        <button
          type="button"
          class="shrink-0 flex items-center gap-2 px-4 py-2 bg-[#8abf44] text-white font-bold text-[13px] rounded-xl hover:bg-[#7ab038] transition active:scale-[0.98] shadow-sm"
          @click="openWizard"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          Ricerca moto guidata
        </button>
        <!-- Titolo SEO + contatore + chip filtri attivi -->
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <h1 class="font-app text-base font-extrabold text-slate-900 tracking-tight">{{ titoloSeo }}</h1>
          <span class="text-[11px] text-slate-400">—</span>
          <span class="text-sm font-bold text-prontoVerde">{{ modelliLabel }}</span>
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900 text-white">Nuovo</span>
          <span v-for="chip in activeFilterChips" :key="chip.key" class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[rgba(138,191,68,0.12)] text-[#5a8a1a] border border-[rgba(138,191,68,0.3)]">
            {{ chip.label }}
          </span>
        </div>
      </div>
    </div>

    <!-- Wizard modal ricerca guidata (key forzata per reset completo ad ogni apertura) -->
    <SearchWizardModal
      v-if="showWizard"
      :key="wizardKey"
      :stats="statsForWizard"
      @close="showWizard = false"
      @apply="onWizardApply"
    />

    <!-- Filtri rapidi: cilindrata + ordinamento prezzo -->
    <div v-if="!loading || paginatedMotos.length > 0" class="bg-white border-b border-slate-100 px-[1%] py-2">
      <div class="max-w-5xl mx-auto flex flex-wrap items-center gap-2">
        <!-- Label -->
        <span class="text-[11px] font-bold text-slate-400 uppercase tracking-widest shrink-0">Filtra:</span>

        <!-- Pill cilindrate -->
        <button
          type="button"
          class="px-3 py-1 rounded-full text-[12px] font-semibold border transition-all"
          :class="!filters.cilindrata ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'"
          @click="filters.cilindrata = ''; loadMotos()"
        >Tutte le cc</button>
        <button
          v-for="cil in stats.cilindrate"
          :key="cil.value"
          type="button"
          class="px-3 py-1 rounded-full text-[12px] font-semibold border transition-all"
          :class="String(filters.cilindrata) === String(cil.value) ? 'bg-[#8abf44] text-white border-[#8abf44]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'"
          @click="filters.cilindrata = String(filters.cilindrata) === String(cil.value) ? '' : String(cil.value); loadMotos()"
        >{{ formatCilindrata(cil.value) }}</button>

        <!-- Separatore -->
        <span class="text-slate-200 mx-1">|</span>

        <!-- Ordinamento prezzo -->
        <span class="text-[11px] font-bold text-slate-400 uppercase tracking-widest shrink-0">Ordina:</span>
        <button
          type="button"
          class="px-3 py-1 rounded-full text-[12px] font-semibold border transition-all"
          :class="sortBy === 'prezzo' ? 'bg-[#8abf44] text-white border-[#8abf44]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'"
          @click="setSortBy(sortBy === 'prezzo' ? 'marca' : 'prezzo')"
        >
          Prezzo {{ sortBy === 'prezzo' ? '↑' : '' }}
        </button>
        <button
          type="button"
          class="px-3 py-1 rounded-full text-[12px] font-semibold border transition-all"
          :class="sortBy === 'cilindrata' ? 'bg-[#8abf44] text-white border-[#8abf44]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'"
          @click="setSortBy(sortBy === 'cilindrata' ? 'marca' : 'cilindrata')"
        >
          Cilindrata {{ sortBy === 'cilindrata' ? '↑' : '' }}
        </button>
      </div>
    </div>

    <div class="w-full px-[1%] py-2 flex-grow">
      <main class="space-y-3 pt-0 max-w-5xl mx-auto">

        <!-- Loading skeleton realistico -->
        <div v-if="loading && !showWizard" class="space-y-3">
          <div v-for="i in 6" :key="i" class="bg-white p-4 rounded-2xl border border-slate-200 animate-pulse">
            <div class="flex flex-col lg:flex-row gap-3">
              <div class="w-full lg:w-[220px] h-[150px] bg-slate-200 rounded-xl shrink-0"></div>
              <div class="flex-1 space-y-3 py-1">
                <div class="h-6 bg-slate-200 rounded w-2/3"></div>
                <div class="h-3 bg-slate-200 rounded w-1/3"></div>
                <div class="h-4 bg-slate-200 rounded w-1/2 mt-4"></div>
                <div class="h-3 bg-slate-200 rounded w-2/5"></div>
              </div>
              <div class="w-full lg:w-[170px] space-y-2 py-1 flex flex-col justify-between">
                <div>
                  <div class="h-3 bg-slate-200 rounded w-1/2 mb-1"></div>
                  <div class="h-8 bg-slate-200 rounded w-full"></div>
                  <div class="h-3 bg-slate-200 rounded w-2/3 mt-1"></div>
                </div>
                <div class="h-10 bg-slate-200 rounded w-full mt-3"></div>
              </div>
            </div>
            <div class="flex gap-2 mt-3">
              <div class="h-6 bg-slate-200 rounded-full w-24"></div>
              <div class="h-6 bg-slate-200 rounded-full w-20"></div>
            </div>
            <div class="grid grid-cols-4 gap-2 mt-3">
              <div class="h-20 bg-slate-200 rounded-xl"></div>
              <div class="h-20 bg-slate-200 rounded-xl"></div>
              <div class="h-20 bg-slate-200 rounded-xl"></div>
              <div class="h-20 bg-slate-200 rounded-xl"></div>
            </div>
          </div>
        </div>

        <section aria-label="Risultati della ricerca">
          <div v-if="paginatedMotos.length > 0" class="space-y-3">
            <ListaCard
              v-for="(moto, idx) in paginatedMotos"
              :key="moto._id || moto.id"
              :moto="moto"
              :card-image="getCardImage(moto)"
              :gallery-images="getMotoImages(moto)"
              :gallery-index="cardImageIndexById[getMotoKey(moto)] ?? 0"
              :citta-label="provinciaSelezionata || 'Italia'"
              :offerte-in-citta="(cardDataByMotoId[getMotoKey(moto)] || {}).offerte ?? (moto.concessionari?.length || 0)"
              :ufficiali="(cardDataByMotoId[getMotoKey(moto)] || {}).ufficiali ?? 0"
              :multimarca="(cardDataByMotoId[getMotoKey(moto)] || {}).multimarca ?? 0"
              :prezzo-label="moto.prezzo ? `€ ${Number(moto.prezzo).toLocaleString()}` : 'Prezzo su richiesta'"
              :rata-mensile="rataMensile(moto)"
              :stock="(cardDataByMotoId[getMotoKey(moto)] || {}).stock || { pronta: 0, ordinabili: 0, inArrivo: 0 }"
              :promozioni="(cardDataByMotoId[getMotoKey(moto)] || {}).promozioni || { km0: 0, extraSconto: 0, immatricolazione: 0, accessori: 0 }"
              :servizi="(cardDataByMotoId[getMotoKey(moto)] || {}).servizi || { permuta: 0, contovendita: 0, finanziamento: 0 }"
              :colori="(cardDataByMotoId[getMotoKey(moto)] || {}).colori || []"
              @open="goToMoto"
              @update-gallery-index="(i) => setCardGalleryIndex(moto, i)"
            />
          </div>

          <div v-else class="text-center py-8">
            <div class="text-6xl mb-4">🔍</div>
            <h3 class="text-xl font-semibold text-slate-900 mb-2">Nessuna moto trovata</h3>
            <p class="text-slate-600 mb-4">Prova a modificare i filtri di ricerca</p>
            <button type="button" class="btn-cta bg-prontoVerde text-white px-6 py-2 rounded-xl hover:bg-[#7ab038] transition-colors" @click="resetFilters">Reset Filtri</button>
          </div>
        </section>

        <!-- Paginazione -->
        <div v-if="!loading && totalPages > 1" class="mt-4 pt-3 border-t border-slate-200">
          <nav class="hidden lg:flex items-center justify-center gap-1" aria-label="Paginazione risultati">
            <button type="button" class="flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 hover:border-slate-300 transition" :disabled="currentPage <= 1" aria-label="Pagina precedente" @click="goToPage(currentPage - 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg>
            </button>
            <button v-for="p in visiblePages" :key="String(p)" type="button" :class="['flex items-center justify-center min-w-[40px] h-10 px-3 rounded-xl text-sm font-semibold transition', p === currentPage ? 'bg-prontoVerde text-white shadow-sm' : 'border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300']" :disabled="p === '...'" @click="p !== '...' && goToPage(p)">{{ p }}</button>
            <button type="button" class="flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 hover:border-slate-300 transition" :disabled="currentPage >= totalPages" aria-label="Pagina successiva" @click="goToPage(currentPage + 1)">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
            </button>
          </nav>
          <div class="lg:hidden flex justify-center mt-4">
            <button type="button" class="w-full max-w-[280px] py-4 px-6 rounded-xl border-2 border-slate-200 text-slate-700 font-bold text-[14px] hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all" @click="goToPage(currentPage + 1)">
              Carica altre offerte
            </button>
          </div>
          <p class="text-center text-xs text-slate-500 mt-2 lg:mt-3">Pagina {{ currentPage }} di {{ totalPages || 1 }} – {{ paginatedMotos.length }} di {{ totalMotos || paginatedMotos.length }} offerte</p>
        </div>
      </main>
    </div>

    <!-- Footer - da lista.html con link Nuxt -->
    <footer class="bg-white mt-16">
      <div class="w-full px-[1%] py-12">
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-6">
          <div class="text-center">
            <h3 class="font-bold text-[13px] uppercase tracking-widest text-slate-900 mb-4">Categorie moto</h3>
            <ul class="space-y-2.5 text-[13px]">
              <li><NuxtLink to="/?categoria=Scooter%20Ruote%20alte" class="text-slate-900 hover:text-prontoVerde transition">Scooter nuovi</NuxtLink></li>
              <li><NuxtLink to="/?categoria=Sportive" class="text-slate-900 hover:text-prontoVerde transition">Sportive nuove</NuxtLink></li>
              <li><NuxtLink to="/?categoria=Naked" class="text-slate-900 hover:text-prontoVerde transition">Naked nuove</NuxtLink></li>
              <li><NuxtLink to="/moto/usato/concessionari" class="text-slate-900 hover:text-prontoVerde transition">Moto usate</NuxtLink></li>
            </ul>
          </div>
          <div class="text-center">
            <h3 class="font-bold text-[13px] uppercase tracking-widest text-slate-900 mb-4">Per gli utenti</h3>
            <ul class="space-y-2.5 text-[13px]">
              <li><NuxtLink to="/moto/usato/privati" class="text-slate-900 hover:text-prontoVerde transition">Come funziona ProntoMoto</NuxtLink></li>
              <li><NuxtLink to="/" class="text-slate-900 hover:text-prontoVerde transition">Moto nuove</NuxtLink></li>
              <li><NuxtLink to="/moto-usate" class="text-slate-900 hover:text-prontoVerde transition">Moto usate</NuxtLink></li>
              <li><NuxtLink to="/contatti" class="text-slate-900 hover:text-prontoVerde transition">Contatti</NuxtLink></li>
            </ul>
          </div>
          <div class="text-center">
            <h3 class="font-bold text-[13px] uppercase tracking-widest text-slate-900 mb-4">Per i rivenditori</h3>
            <ul class="space-y-2.5 text-[13px]">
              <li><NuxtLink to="/auth/register-dealer" class="text-slate-900 hover:text-prontoVerde transition">Diventa rivenditore</NuxtLink></li>
              <li><NuxtLink to="/auth/login" class="text-slate-900 hover:text-prontoVerde transition">Accedi</NuxtLink></li>
            </ul>
          </div>
          <div class="text-center">
            <h3 class="font-bold text-[13px] uppercase tracking-widest text-slate-900 mb-4">Azienda</h3>
            <ul class="space-y-2.5 text-[13px]">
              <li><NuxtLink to="/chi-siamo" class="text-slate-900 hover:text-prontoVerde transition">Chi siamo</NuxtLink></li>
              <li><NuxtLink to="/contatti" class="text-slate-900 hover:text-prontoVerde transition">Contatti</NuxtLink></li>
              <li><NuxtLink to="/privacy" class="text-slate-900 hover:text-prontoVerde transition">Privacy Policy</NuxtLink></li>
              <li><NuxtLink to="/termini" class="text-slate-900 hover:text-prontoVerde transition">Termini</NuxtLink></li>
            </ul>
          </div>
        </div>
        <div class="border-t border-slate-200 pt-8 mt-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <AppLogo />
          <p class="text-slate-900 text-[12px] max-w-2xl leading-relaxed">
            ProntoMoto non è un concessionario, ma un servizio indipendente di confronto offerte per moto nuove e usate tra rivenditori e concessionari.
          </p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, onBeforeUnmount } from 'vue'
import ListaCard from '@/components/ListaCard.vue'
import { createMotoUrl } from '@/utils/category-slug'
import { provinciaItalianaToSigla } from '~/utils/italianProvinciaToRegione'

// Utility bar: stesso componente menu utente usato ovunque
const headerUser = useSupabaseUser()

const openDd = ref(null)

const toggleDd = (id) => {
  openDd.value = openDd.value === id ? null : id
}

const pickDd = (filterKey, value) => {
  filters.value[filterKey] = value
  // Filtri correlati: reset cascata
  if (filterKey === 'marca') {
    filters.value.modello = ''
    filters.value.allestimento = ''
  } else if (filterKey === 'modello') {
    filters.value.allestimento = ''
  }
  openDd.value = null
}

const applyFilters = () => {
  openDd.value = null
  loadMotos()
}

const removeFilter = (key) => {
  filters.value[key] = ''
}

const formatCilindrata = (val) => {
  if (!val) return ''
  const n = parseInt(val)
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.', ',')} cc`
  return `${n} cc`
}

const cilindrataLabel = computed(() => {
  if (!filters.value.cilindrata) return ''
  return formatCilindrata(filters.value.cilindrata)
})

// Costruisce la frase SEO: "Moto Nuove Honda SH 125 a Milano"
const titoloSeo = computed(() => {
  const parti = ['Moto Nuove']
  if (filters.value.marca) parti.push(filters.value.marca)
  if (filters.value.modello) parti.push(filters.value.modello)
  if (filters.value.categoria && !filters.value.marca) parti.splice(1, 0, filters.value.categoria)
  if (filters.value.provincia) parti.push(`in ${filters.value.provincia}`)
  else parti.push('in Italia')
  return parti.join(' ')
})

const modelliLabel = computed(() => {
  const n = Number(totalMotos.value ?? 0)
  if (n === 1) return '1 modello'
  return `${n} modelli`
})

// Mantenuti per compatibilità con eventuali altri usi
const titoloH1 = computed(() => {
  if (filters.value.marca && filters.value.modello) return `${filters.value.marca} ${filters.value.modello}`
  if (filters.value.marca) return filters.value.marca
  if (filters.value.categoria) return filters.value.categoria
  return 'Moto Nuove'
})

const sottotitoloH1 = computed(() => {
  if (filters.value.provincia) return `in ${filters.value.provincia}`
  return 'in Italia'
})

const activeFilterChips = computed(() => {
  const chips = []
  if (filters.value.categoria) chips.push({ key: 'categoria', label: filters.value.categoria })
  if (filters.value.cilindrata) chips.push({ key: 'cilindrata', label: formatCilindrata(filters.value.cilindrata) })
  if (filters.value.provincia) chips.push({ key: 'provincia', label: filters.value.provincia })
  if (filters.value.marca) chips.push({ key: 'marca', label: filters.value.marca })
  if (filters.value.modello) chips.push({ key: 'modello', label: filters.value.modello })
  if (filters.value.allestimento) chips.push({ key: 'allestimento', label: filters.value.allestimento })
  return chips
})

const locationMatchesFilter = (concessionario, filtro) => {
  const qRaw = (filtro || '').toString().trim()
  if (!qRaw) return true
  const q = qRaw.toLowerCase()
  const citta = (concessionario.citta || '').toString().trim().toLowerCase()
  const comune = (concessionario.comune || '').toString().trim().toLowerCase()
  const provinciaRaw = (concessionario.provincia || '').toString().trim()
  const provincia = provinciaRaw.toLowerCase()
  const qSigla = provinciaItalianaToSigla(qRaw)?.toUpperCase() ?? null
  const dealerSigla = provinciaItalianaToSigla(provinciaRaw)?.toUpperCase() ?? null
  if (qSigla && dealerSigla && qSigla === dealerSigla) return true
  if (q.length === 2 && /^[a-z]{2}$/.test(q)) {
    const two = provinciaRaw.replace(/\s/g, '').toUpperCase()
    if (two.length === 2 && two === q.toUpperCase()) return true
  }
  return citta === q || comune === q || provincia === q
    || citta.includes(q) || comune.includes(q) || provincia.includes(q)
}

/** Coerente con la scheda moto ([slug]__.vue): null/vuoto = su ordinazione (ordinabili). */
const isStatoOrdinabili = (stato) => {
  const s = (stato == null ? '' : String(stato)).trim()
  return !s || s === 'ordinabili'
}

const parsePromoObj = (p) => {
  if (!p) return {}
  if (typeof p === 'string') {
    try {
      return JSON.parse(p)
    } catch {
      return {}
    }
  }
  return typeof p === 'object' ? p : {}
}

const dealerColoriNomi = (d) => {
  const out = new Set()
  if (Array.isArray(d.colori)) {
    d.colori.forEach((c) => {
      if (typeof c === 'string' && c.trim()) out.add(c.trim())
    })
  }
  if (d.colore) {
    if (typeof d.colore === 'string') {
      try {
        const j = JSON.parse(d.colore)
        if (Array.isArray(j)) {
          j.forEach((x) => {
            const n = typeof x === 'string' ? x : (x?.nome || x?.name)
            if (n) out.add(String(n).trim())
          })
        } else {
          out.add(d.colore.trim())
        }
      } catch {
        out.add(d.colore.trim())
      }
    }
  }
  return [...out]
}

const hasFinanziamentoRow = (d) => {
  const o = d.offerte_finanziamento
  if (!o) return false
  if (typeof o === 'string') {
    try {
      return hasFinanziamentoRow({ offerte_finanziamento: JSON.parse(o) })
    } catch {
      return false
    }
  }
  if (typeof o !== 'object') return false
  const vals = Object.values(o)
  return vals.some((v) => v === true || v === 'true' || (v && typeof v === 'object' && Object.keys(v).length > 0))
}

/** Promozioni / colori / finanziamento dalla riga moto_concessionari (come modifica-moto). */
const aggregateCardInsights = (moto, zona, inclusiList = []) => {
  const all = moto.concessionari || []
  const inZona = zona ? all.filter((c) => locationMatchesFilter(c, zona)) : all
  const prezzoListino = moto.prezzo != null ? Number(moto.prezzo) : 0
  let km0 = 0
  let extraSconto = 0
  let immatricolazione = 0
  let accessori = 0
  let finanziamento = 0
  const coloriSet = new Set()
  for (const d of inZona) {
    if (d.km_zero === true || d.km_zero === 'true') km0++
    const p = parsePromoObj(d.promozioni)
    if (p.messaSuStrada === true || p.messaSuStrada === 'true') immatricolazione++
    const extraPromo = inclusiList.length
      ? inclusiList.some((inc) => inc.chiave !== 'messaSuStrada' && (p[inc.chiave] === true || p[inc.chiave] === 'true'))
      : [p.bollaInclusa, p.garanziaEstesa, p.primaRevisione, p.assicurazioneScontata].some((v) => v === true || v === 'true')
    if (extraPromo) accessori++
    const ps = d.prezzo_speciale != null ? Number(d.prezzo_speciale) : NaN
    if (prezzoListino > 0 && Number.isFinite(ps) && ps < prezzoListino) extraSconto++
    if (hasFinanziamentoRow(d)) finanziamento++
    dealerColoriNomi(d).forEach((c) => coloriSet.add(c))
  }
  return {
    promozioni: { km0, extraSconto, immatricolazione, accessori },
    servizi: { permuta: 0, contovendita: 0, finanziamento },
    colori: [...coloriSet].sort((a, b) => a.localeCompare(b, 'it'))
  }
}

const getUfficiali = (moto) => {
  if (!moto.concessionari) return 0
  const inZona = filters.value.provincia
    ? moto.concessionari.filter(c => locationMatchesFilter(c, filters.value.provincia))
    : moto.concessionari
  return inZona.filter(c => (c.tipo_concessionario || '').toLowerCase().includes('ufficial')).length
}

const getMultimarca = (moto) => {
  if (!moto.concessionari) return 0
  const inZona = filters.value.provincia
    ? moto.concessionari.filter(c => locationMatchesFilter(c, filters.value.provincia))
    : moto.concessionari
  return inZona.filter(c => !(c.tipo_concessionario || '').toLowerCase().includes('ufficial')).length
}

const rataMensile = (moto) => {
  if (!moto.prezzo || moto.prezzo < 1000) return null
  const rata = Math.round(moto.prezzo / 84)
  return rata >= 1 ? rata.toString() : null
}

const handleClickOutside = (e) => {
  if (filtersSection.value && !filtersSection.value.contains(e.target)) {
    openDd.value = null
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('click', handleClickOutside)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', handleClickOutside)
  }
})

// Data
const route = useRoute()
const motos = useState('homeMotos', () => [])
const loading = ref(true)
const currentPage = ref(1)
const itemsPerPage = 12
const sortBy = ref('marca')
const setSortBy = (val) => {
  sortBy.value = val
  currentPage.value = 1
  loadMotos()
}
const filtersSection = ref(null)
const totalMotos = useState('homeTotalMotos', () => 0) // Totale moto dal server

// Card gallery state (per-moto)
const cardImageIndexById = ref({})

const getMotoKey = (moto) => {
  return String(moto?._id || moto?.id || '')
}

const getMotoImages = (moto) => {
  const imgs = []
  if (moto?.immagineUrl) imgs.push(moto.immagineUrl)
  if (Array.isArray(moto?.immaginiGallery)) imgs.push(...moto.immaginiGallery)
  // Unique + valid
  return Array.from(new Set(imgs.filter(Boolean)))
}

const getCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (!imgs.length) return ''
  const idx = cardImageIndexById.value[key] ?? 0
  const safeIdx = Math.max(0, Math.min(idx, imgs.length - 1))
  if (safeIdx !== idx) cardImageIndexById.value[key] = safeIdx
  return imgs[safeIdx]
}

const prevCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (imgs.length <= 1) return
  const idx = cardImageIndexById.value[key] ?? 0
  cardImageIndexById.value[key] = (idx - 1 + imgs.length) % imgs.length
}

const nextCardImage = (moto) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (imgs.length <= 1) return
  const idx = cardImageIndexById.value[key] ?? 0
  cardImageIndexById.value[key] = (idx + 1) % imgs.length
}

/** Sincronizza l'indice galleria dalla ListaCard (thumbnail / swipe futuro) */
const setCardGalleryIndex = (moto, i) => {
  const key = getMotoKey(moto)
  const imgs = getMotoImages(moto)
  if (!key || imgs.length <= 1) return
  const safe = Math.max(0, Math.min(Number(i) || 0, imgs.length - 1))
  cardImageIndexById.value = { ...cardImageIndexById.value, [key]: safe }
}


// Filters
const filters = ref({
  categoria: '',
  cilindrata: '',
  marca: '',
  modello: '',
  allestimento: '',
  provincia: ''
})

const allowedFilters = ['categoria', 'cilindrata', 'marca', 'modello', 'allestimento', 'provincia']

// Wizard modal ricerca guidata
const showWizard = ref(false)
const wizardKey = ref(0)

const openWizard = async () => {
  // Reset filtri
  filters.value.categoria = ''
  filters.value.cilindrata = ''
  filters.value.marca = ''
  filters.value.provincia = ''
  filters.value.modello = ''
  filters.value.allestimento = ''
  currentPage.value = 1
  // Statistiche senza debounce: il wizard step 1 usa conteggi globali; altrimenti restano vecchie (es. dopo provincia)
  if (statsTimeout) {
    clearTimeout(statsTimeout)
    statsTimeout = null
  }
  await loadStats(true)
  await loadCategorieTipologie()
  wizardKey.value++
  showWizard.value = true
  loadMotos()
}

const onWizardApply = (selected) => {
  // Applica i nuovi filtri e ricarica le card solo ora (wizard completato)
  filters.value.categoria = selected.categoria || ''
  filters.value.cilindrata = selected.cilindrata || ''
  filters.value.marca = selected.marca || ''
  filters.value.provincia = selected.provincia || selected.citta || ''
  filters.value.modello = ''
  filters.value.allestimento = ''
  currentPage.value = 1
  loadMotos()
}

const sanitizeFilters = (input) => {
  const sanitized = {}
  for (const key of allowedFilters) {
    if (input?.[key] === undefined || input?.[key] === null) continue
    const value = typeof input[key] === 'string' ? input[key].trim() : input[key]
    sanitized[key] = value
  }
  return sanitized
}

const buildCleanFilters = () => {
  const cleanFilters = {}
  for (const key of allowedFilters) {
    const value = filters.value[key]
    if (value !== null && value !== undefined) {
      const trimmed = String(value).trim()
      if (trimmed !== '') {
        cleanFilters[key] = trimmed
      }
    }
  }
  return cleanFilters
}

const onUpdateFilters = (newFilters) => {
  const sanitized = sanitizeFilters(newFilters)
  let changed = false
  for (const key of allowedFilters) {
    const nextValue = sanitized[key] !== undefined ? sanitized[key] : filters.value[key]
    if (nextValue !== filters.value[key]) {
      changed = true
      break
    }
  }
  if (!changed) return
  filters.value = { ...filters.value, ...sanitized }
}

// Evita side-effects (watch filtri) durante il ripristino stato quando si rientra dal modal
const isRestoringFromModal = ref(false)

// Carica i filtri salvati all'avvio (quando si torna dal modal)
onMounted(async () => {
  loadFromStorage()
  isRestoringFromModal.value = true
  const returnFromModal = typeof window !== 'undefined'
    ? sessionStorage.getItem('returnFromModal') === '1'
    : false
  if (returnFromModal && typeof window !== 'undefined') {
    sessionStorage.removeItem('returnFromModal')
  }

  // Ripristina anche la pagina della lista (fondamentale quando sei in fondo/paginazione)
  const savedListPageRaw = typeof window !== 'undefined' ? sessionStorage.getItem('selectedListPage') : null
  const savedListPage = savedListPageRaw ? parseInt(savedListPageRaw, 10) : NaN
  if (Number.isFinite(savedListPage) && savedListPage > 0) {
    currentPage.value = savedListPage
  }

  // Prima prova a caricare tutti i filtri dal sessionStorage
  const savedFilters = sessionStorage.getItem('filters')
  if (savedFilters) {
    try {
      const parsed = JSON.parse(savedFilters)
      // Pulisci i filtri caricati: mantieni solo i campi previsti
  const cleanParsed = {}
      for (const key of allowedFilters) {
        if (parsed[key] !== undefined && parsed[key] !== null) {
          const trimmed = String(parsed[key]).trim()
          if (trimmed !== '') {
            cleanParsed[key] = trimmed
          }
        }
      }
      if (!cleanParsed.provincia && parsed.citta) {
        const t = String(parsed.citta).trim()
        if (t) cleanParsed.provincia = t
      }
      // Ripristina solo i filtri validi
      filters.value = { ...filters.value, ...cleanParsed }
      // Sovrascrivi i filtri salvati per rimuovere chiavi sporche
      sessionStorage.setItem('filters', JSON.stringify(cleanParsed))
    } catch (e) {
      console.error('❌ Errore nel parsing dei filtri salvati:', e)
    }
  }
  
  // Fallback: carica solo la città dal localStorage (per compatibilità)
  const savedProvincia = localStorage.getItem('selectedProvincia')
  const legacyCitta = localStorage.getItem('selectedCitta')
  if (savedProvincia && !filters.value.provincia) {
    filters.value.provincia = savedProvincia
  } else if (legacyCitta && !filters.value.provincia) {
    filters.value.provincia = legacyCitta
  }
  
  if (Array.isArray(motos.value) && motos.value.length > 0) {
    // Dati già in memoria (torno indietro da dettaglio/confronta): evita reload lista
    loading.value = false
    if (inclusiList.value.length === 0) {
      inclusiList.value = await getInclusiNelPrezzo()
    }
    await loadCategorieTipologie()
    if (!stats.value || stats.value.categorie?.length === 0) {
      await loadStats(true)
    }
  } else {
    const loadInclusi = async () => { inclusiList.value = await getInclusiNelPrezzo() }
    await Promise.all([
      loadMotos(),
      loadStats(true),
      loadInclusi(),
      loadCategorieTipologie()
    ])
  }

  // Ricerca guidata: si apre solo dal pulsante "Ricerca moto guidata" (openWizard), non all'ingresso.

  // Ripristina la posizione di scroll DOPO che i dati sono caricati
  await nextTick()
  
  const savedMotoId = sessionStorage.getItem('selectedMotoId')
  const savedScrollPosition = sessionStorage.getItem('scrollPosition')
  
  if (savedMotoId || savedScrollPosition) {
    // Prova prima a scrollare alla card della moto selezionata (più preciso)
    if (savedMotoId) {
      const motoElement = document.querySelector(`[data-moto-id="${savedMotoId}"]`)
      const savedRectTopStr = sessionStorage.getItem('selectedMotoRectTop')
      const savedRectTop = savedRectTopStr != null ? Number(savedRectTopStr) : NaN
      if (motoElement && Number.isFinite(savedRectTop)) {
        let adjustAttempts = 0

        // Scrolla alla card della moto con un offset per centrarla meglio
        const elementTop = motoElement.getBoundingClientRect().top + window.scrollY
        // Offset = rectTop salvato al click (così torni allo stesso pixel rispetto alla card)
        const offset = savedRectTop
        const targetTop = elementTop - offset
        window.scrollTo({ top: targetTop, behavior: 'auto' })
        requestAnimationFrame(() => {
          if (typeof document !== 'undefined') {
            const docH = document.documentElement?.scrollHeight || null
            const innerH = window.innerHeight || null
            const maxScroll = (docH != null && innerH != null) ? Math.max(0, docH - innerH) : null
            const distToBottom = (maxScroll != null) ? (maxScroll - window.scrollY) : null
          }
          
          // Se c'è un piccolo layout shift, correggi senza timeout (massimo 3 frame)
          const rectTopAfter = motoElement.getBoundingClientRect().top
          const delta = rectTopAfter - offset
          if (Math.abs(delta) > 1 && adjustAttempts < 3) {
            adjustAttempts += 1
            window.scrollTo({ top: window.scrollY + delta, behavior: 'auto' })
          }
        })
        sessionStorage.removeItem('scrollPosition')
        sessionStorage.removeItem('selectedMotoId')
        sessionStorage.removeItem('selectedMotoRectTop')
        sessionStorage.removeItem('selectedListPage')
        isRestoringFromModal.value = false
        return
      }
    }
    
    // Fallback: usa la posizione di scroll salvata
    if (savedScrollPosition) {
      const scrollY = parseInt(savedScrollPosition, 10)
      // Usa requestAnimationFrame per assicurarsi che il DOM sia completamente renderizzato
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: 'auto' })
        sessionStorage.removeItem('scrollPosition')
        sessionStorage.removeItem('selectedMotoId')
        sessionStorage.removeItem('selectedMotoRectTop')
        sessionStorage.removeItem('selectedListPage')
      })
    }
  }

  isRestoringFromModal.value = false
})

// Stats for filters
const stats = useState('homeStats', () => ({
  categorie: [],
  cilindrate: [],
  marche: [],
  modelli: [],
  allestimenti: [],
  provincie: []
}))

/** Ordine etichette "Tipo" da API tipologie; conteggi da stats */
const categorieTipologieRows = ref([])
const categoriePerFiltro = computed(() => {
  const countMap = new Map((stats.value.categorie || []).map((c) => [c.name, c.count]))
  const rows = categorieTipologieRows.value
  if (Array.isArray(rows) && rows.length > 0) {
    return rows.map((r) => ({
      name: r.nome,
      count: countMap.get(r.nome) ?? 0
    }))
  }
  return stats.value.categorie || []
})

async function loadCategorieTipologie () {
  try {
    const rows = await $fetch('/api/categorie-moto')
    categorieTipologieRows.value = Array.isArray(rows) ? rows : []
  } catch (e) {
    console.warn('loadCategorieTipologie', e)
    categorieTipologieRows.value = []
  }
}

/** Wizard: stesse categorie (ordine) del dropdown Tipo */
const statsForWizard = computed(() => ({
  ...stats.value,
  categorie: categoriePerFiltro.value
}))

// Stato loading per le statistiche
const loadingStats = ref(false)


// Computed
const provinciaSelezionata = computed(() => {
  return filters.value.provincia
})

watch(() => filters.value.provincia, (val) => {
  const trimmed = (val || '').toString().trim()
  if (trimmed) {
    localStorage.setItem('selectedProvincia', trimmed)
  } else {
    localStorage.removeItem('selectedProvincia')
  }
})

const sortMotos = (list) => {
  const sorted = [...list]
  sorted.sort((a, b) => {
    switch (sortBy.value) {
      case 'prezzo':
        return (a.prezzo || 0) - (b.prezzo || 0)
      case 'cilindrata':
        return (a.cilindrata || 0) - (b.cilindrata || 0)
      default:
        return a.marca.localeCompare(b.marca)
    }
  })
  return sorted
}

const sortedMotos = computed(() => {
  return sortMotos(motos.value)
})

const filteredMotos = computed(() => {
  // Quando usiamo paginazione server, i filtri sono già applicati in API
  if (serverTotalPages.value > 0) {
    return sortedMotos.value
  }

  // Fallback client-side filtering (solo se non usiamo paginazione server)
  let filtered = [...motos.value]
  if (filters.value.categoria) {
    filtered = filtered.filter(moto => moto.categoria === filters.value.categoria)
  }
  if (filters.value.cilindrata) {
    filtered = filtered.filter(moto => {
      const motoCilindrataNormalizzata = normalizeCilindrata(moto.cilindrata, moto.modello)
      return motoCilindrataNormalizzata === parseInt(filters.value.cilindrata)
    })
  }
  if (filters.value.marca) {
    filtered = filtered.filter(moto => moto.marca === filters.value.marca)
  }
  if (filters.value.modello) {
    filtered = filtered.filter(moto => moto.modello === filters.value.modello)
  }
  if (filters.value.allestimento) {
    const prefix = (filters.value.allestimento || '').toString().trim().toLowerCase()
    filtered = filtered.filter(moto => {
      const val = (moto.allestimento || '').toString().trim().toLowerCase()
      return !!val && val.startsWith(prefix)
    })
  }

  return sortMotos(filtered)
})

// Usa totalPages dal server se disponibile, altrimenti calcola dal client
const totalPages = computed(() => {
  // Se abbiamo un totale dal server, usalo
  if (serverTotalPages.value > 0) {
    return serverTotalPages.value
  }
  // Altrimenti calcola dal client
  return Math.ceil(filteredMotos.value.length / itemsPerPage)
})

const serverTotalPages = useState('homeServerTotalPages', () => 0)

// Usa direttamente i dati dal server (già paginati)
const paginatedMotos = computed(() => {
  // Se usiamo paginazione lato server, restituisci direttamente le moto caricate
  // Altrimenti usa la paginazione lato client
  if (serverTotalPages.value > 0) {
    return filteredMotos.value
  }
  // Fallback: paginazione lato client
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredMotos.value.slice(start, end)
})

// Inclusi nel prezzo (dal DB) per conteggi dinamici
const { getInclusiNelPrezzo } = useInclusiNelPrezzo()
const inclusiList = ref([])

// Precomputa dati card (evita ricalcoli per ogni moto ad ogni render)
const cardDataByMotoId = computed(() => {
  const zona = provinciaSelezionata.value || null
  const list = inclusiList.value
  const map = {}
  for (const moto of paginatedMotos.value) {
    const id = String(moto?._id || moto?.id || '')
    if (!id) continue
    const offerte = zona ? getConcessionariInCitta(moto, zona) : (moto.concessionari?.length || 0)
    const insights = aggregateCardInsights(moto, zona, list)
    const catalogRows = Array.isArray(moto.colori_costruttore) ? moto.colori_costruttore : []
    const colori =
      catalogRows.length > 0
        ? catalogRows.map((c) => {
          if (typeof c === 'string') return { nome: c }
          const nome = (c?.nome || c?.name || '').toString().trim()
          if (!nome) return null
          const hexRaw = (c?.hex || '').toString().trim()
          const hex = hexRaw && /^#?[0-9a-fA-F]{3,8}$/.test(hexRaw)
            ? (hexRaw.startsWith('#') ? hexRaw : `#${hexRaw}`)
            : undefined
          return hex ? { nome, hex } : { nome }
        }).filter(Boolean)
        : insights.colori.map((n) => ({ nome: n }))
    map[id] = {
      offerte,
      ufficiali: getUfficiali(moto),
      multimarca: getMultimarca(moto),
      stock: getStatiConsegnaInCitta(moto, zona),
      promozioni: insights.promozioni,
      servizi: insights.servizi,
      colori
    }
  }
  return map
})

const visiblePages = computed(() => {
  const pages = []
  const total = totalPages.value || 1
  const current = currentPage.value || 1
  
  if (total <= 7) {
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
  } else {
    if (current <= 4) {
      for (let i = 1; i <= 5; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    } else if (current >= total - 3) {
      pages.push(1)
      pages.push('...')
      for (let i = total - 4; i <= total; i++) {
        pages.push(i)
      }
    } else {
      pages.push(1)
      pages.push('...')
      for (let i = current - 1; i <= current + 1; i++) {
        pages.push(i)
      }
      pages.push('...')
      pages.push(total)
    }
  }
  
  return pages
})

// Confronto moto (max 4)
const { toggleCompare, compareIds, isInCompare: checkInCompare, canAddMore, loadFromStorage } = useCompareMotos()

const isInCompare = (motoId) => checkInCompare(motoId)

const canAddToCompare = (motoId) => checkInCompare(motoId) || canAddMore()

const onToggleCompare = (moto) => {
  const motoId = getMotoKey(moto)
  if (!motoId) return
  toggleCompare(motoId)
}


// Methods
const goToMoto = async (moto) => {
  const motoId = String(moto?._id || moto?.id || '')
  let cardRectTop = null
  if (typeof document !== 'undefined' && motoId) {
    const el = document.querySelector(`[data-moto-id="${motoId}"]`)
    cardRectTop = el ? el.getBoundingClientRect().top : null
  }
  // Crea URL dai dati del DB: preferisci categoria_slug/slug, fallback con createMotoUrl
  let baseUrl = (moto?.categoria_slug && moto?.slug)
    ? `/${moto.categoria_slug}/${moto.slug}`
    : ''
  if (!baseUrl && moto?.categoria && moto?.marca && moto?.modello) {
    baseUrl = createMotoUrl({ categoria: moto.categoria, marca: moto.marca, modello: moto.modello })
  }
  if (!baseUrl) {
    console.error('[goToMoto] URL mancante: servono categoria_slug+slug oppure categoria/marca/modello', moto)
    return
  }
  
  // Salva TUTTI i filtri nel sessionStorage prima di aprire il modal
  // Pulisci i filtri: mantieni solo i campi previsti
  const safeFiltersForStorage = {}
  for (const key of allowedFilters) {
    if (filters.value[key] !== undefined && filters.value[key] !== null) {
      const trimmed = String(filters.value[key]).trim()
      if (trimmed !== '') {
        safeFiltersForStorage[key] = trimmed
      }
    }
  }
  sessionStorage.setItem('filters', JSON.stringify(safeFiltersForStorage))

  // Salva la rotta corrente per un ritorno più rapido dal modal
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('lastListRoute', route.fullPath)
    sessionStorage.setItem('returnFromModal', '1')
  }
  
  // Salva il logo della card per riuso nel modal
  if (typeof window !== 'undefined' && motoId) {
    const logo =
      moto?.logo_marca ||
      moto?.logoMarca ||
      moto?.logo_url ||
      moto?.logoUrl ||
      ''
    if (logo) {
      sessionStorage.setItem(`motoLogo:${motoId}`, logo)
    }
  }
  
  // Salva la posizione di scroll PRIMA di navigare al modal
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('scrollPosition', window.scrollY.toString())
    sessionStorage.setItem('selectedMotoId', moto._id || moto.id)
    sessionStorage.setItem('selectedListPage', String(currentPage.value))
    if (typeof cardRectTop === 'number' && Number.isFinite(cardRectTop)) {
      sessionStorage.setItem('selectedMotoRectTop', String(cardRectTop))
    }
  }
  
  // Salva anche la città selezionata nel localStorage (per compatibilità)
  if (filters.value.provincia) {
    localStorage.setItem('selectedProvincia', filters.value.provincia)
  } else {
    localStorage.removeItem('selectedProvincia')
  }

  // Naviga alla scheda (?id= aiuta il lookup anche se slug/categoria non coincidono col DB)
  const q = new URLSearchParams()
  q.set('modal', 'true')
  if (motoId) q.set('id', motoId)
  const targetUrl = `${baseUrl}?${q.toString()}`
  if (typeof window !== 'undefined') {
    const key = baseUrl
    try {
      const raw = sessionStorage.getItem('slugToId') || '{}'
      const map = JSON.parse(raw)
      map[key] = String(motoId)
      sessionStorage.setItem('slugToId', JSON.stringify(map))
    } catch (e) {
      sessionStorage.removeItem('slugToId')
    }
  }
  await navigateTo(targetUrl)
}

const getConcessionariInCitta = (moto, citta) => {
  if (!moto.concessionari) return 0
  return moto.concessionari.filter(concessionario =>
    locationMatchesFilter(concessionario, citta)
  ).length
}

const getStatiConsegnaInCitta = (moto, citta) => {
  if (!moto.concessionari) return { pronta: 0, ordinabili: 0, inArrivo: 0 }
  const inCitta = citta
    ? moto.concessionari.filter(c => locationMatchesFilter(c, citta))
    : moto.concessionari
  return {
    pronta: inCitta.filter(c => c.stato_consegna === 'in_pronta_consegna').length,
    // Su ordinazione: stato ordinabili oppure offerta non attiva (anche se lo stato è valorizzato diversamente in legacy)
    ordinabili: inCitta.filter((c) => {
      if (c.offerta_attiva === false) return true
      return isStatoOrdinabili(c.stato_consegna)
    }).length,
    inArrivo: inCitta.filter(c => c.stato_consegna === 'in_arrivo').length
  }
}

  const resetFilters = async () => {
  filters.value = {
    categoria: '',
    cilindrata: '',
    marca: '',
    modello: '',
    allestimento: '',
    provincia: ''
  }
  currentPage.value = 1
  // Quando si resettano i filtri, ricarica moto pagina 1 e statistiche
  // (è un'azione esplicita dell'utente, quindi carichiamo le moto)
  await Promise.all([
    loadMotos(),
    loadStats(true)
  ])
}

const scrollToFilters = () => {
  const target = filtersSection.value
  if (target) {
    target.scrollIntoView({ behavior: 'smooth' })
  }
}


// Funzione per normalizzare le cilindrate (raggruppa 124 in 125, etc.)
const normalizeCilindrata = (cilindrata, modello = '') => {
  if (!cilindrata && !modello) return null

  const bucketize = (cc) => {
    if (cc <= 80) return 50
    if (cc <= 170) return 125
    if (cc <= 300) return 300
    if (cc <= 500) return 500
    if (cc <= 650) return 650
    if (cc <= 800) return 800
    if (cc <= 1000) return 1000
    if (cc <= 1300) return 1300
    return 1400
  }
  
  // Prima controlla se nel modello c'è un numero
  if (modello) {
    const modelloStr = modello.toString()
    const numeroNelModello = modelloStr.match(/\d+/)
    if (numeroNelModello) {
      const numero = parseInt(numeroNelModello[0])
      // Se il numero è una cilindrata valida, usalo
      if (numero >= 50 && numero <= 2000) {
        return bucketize(numero)
      }
    }
  }
  
  // Se non c'è nel modello, usa la cilindrata numerica
  const cc = parseInt(cilindrata)
  if (!cc) return null
  
  return bucketize(cc)
}

// Load motos with pagination (ottimizzato per performance)
const loadMotos = async () => {
  try {
    loading.value = true
    const requestId = ++motosRequestId
    
    // Pulisci i filtri: rimuovi campi non previsti e valori vuoti
    const cleanFilters = buildCleanFilters()
    
    const response = await $fetch('/api/motos', { 
      query: {
        page: currentPage.value,
        limit: 24,
        sort: sortBy.value,
        ...cleanFilters
      }
    })
    if (requestId !== motosRequestId) return
    
    // Gestisci sia il formato nuovo (con data) che quello vecchio (array diretto)
    // Sostituisci sempre i dati quando cambia pagina (paginazione lato server)
    if (response && Array.isArray(response)) {
      // Formato vecchio: array diretto
      motos.value = response
    } else if (response && response.data && Array.isArray(response.data)) {
      // Formato nuovo: oggetto con data
      motos.value = response.data
      // Aggiorna totalPages e totalMotos dal response
      if (response.total !== undefined) {
        totalMotos.value = response.total
        serverTotalPages.value = Math.ceil(response.total / 24)
      }
    } else {
      console.error('❌ Formato risposta non valido:', response)
      console.error('❌ Tipo:', typeof response, 'Keys:', response ? Object.keys(response) : 'null/undefined')
      motos.value = []
    }
  } catch (error) {
    console.error('❌ Errore caricamento moto:', error)
    const errorMessage = error?.data?.message || error?.message || error?.statusMessage || 'Errore sconosciuto nel caricamento delle moto'
    alert('Errore nel caricamento delle moto: ' + errorMessage + '\n\nControlla la console per i dettagli.')
    motos.value = []
  } finally {
    if (motosRequestId > 0) {
      loading.value = false
    }
  }
}

// Debounce per loadStats per evitare chiamate eccessive
let statsTimeout = null
let motosRequestId = 0
let statsRequestId = 0

// Carica statistiche da API dedicata
const loadStats = async (immediate = false, isCittaChange = false) => {
  // Se immediate è true, esegui subito (utile per onMounted)
  if (immediate) {
    if (statsTimeout) {
      clearTimeout(statsTimeout)
      statsTimeout = null
    }
    await loadStatsInternal()
    return
  }
  
// Debounce ridotto per cambio città (150ms), normale per altri (300ms)
  const debounceTime = isCittaChange ? 120 : 240
  
  // Altrimenti usa debounce
  if (statsTimeout) {
    clearTimeout(statsTimeout)
  }
  statsTimeout = setTimeout(async () => {
    await loadStatsInternal()
    statsTimeout = null
  }, debounceTime)
}

const loadStatsInternal = async () => {
  loadingStats.value = true
  try {
    const requestId = ++statsRequestId
    // Pulisci i filtri: rimuovi campi non previsti e valori vuoti
    const cleanFilters = buildCleanFilters()
    
    const res = await $fetch('/api/motos/stats', {
      query: {
        ...cleanFilters
      }
    })
    if (requestId !== statsRequestId) return
    if (res) {
      stats.value = {
        categorie: Array.isArray(res.categorie) ? res.categorie : [],
        cilindrate: Array.isArray(res.cilindrate) ? res.cilindrate : [],
        marche: Array.isArray(res.marche) ? res.marche : [],
        modelli: Array.isArray(res.modelli) ? res.modelli : [],
        allestimenti: Array.isArray(res.allestimenti) ? res.allestimenti : [],
        provincie: Array.isArray(res.provincie) ? res.provincie : []
      }
    }
  } catch (error) {
    console.error('❌ Errore caricamento stats:', error)
  } finally {
    if (statsRequestId > 0) {
      loadingStats.value = false
    }
  }
}

const goToPage = async (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // Ricarica le moto per la nuova pagina
    await loadMotos()
  }
}

// Watch filters to reload motos
watch(filters, async (newFilters, oldFilters) => {
  if (isRestoringFromModal.value) {
    return
  }
  const onlyProvinciaChanged =
    newFilters.provincia !== oldFilters.provincia &&
    newFilters.categoria === oldFilters.categoria &&
    newFilters.cilindrata === oldFilters.cilindrata &&
    newFilters.marca === oldFilters.marca &&
    newFilters.modello === oldFilters.modello &&
    newFilters.allestimento === oldFilters.allestimento
  
  // Quando cambiano i filtri:
  // - Ricarica SEMPRE le moto della prima pagina (limit 24) - non tutte le pagine
  // - Aggiorna le statistiche
  // - Le altre pagine verranno caricate solo quando l'utente cambia pagina esplicitamente
  currentPage.value = 1
  
  // Aggiorna sempre le statistiche
  if (onlyProvinciaChanged) {
    await loadStats(false, true)
  } else {
    // Aggiorna statistiche per altri cambi
    loadStats()
  }
  
  // Ricarica SEMPRE le moto della pagina 1 (limit 24) ad ogni cambio filtro
  loadMotos()
}, { deep: true })

</script>
