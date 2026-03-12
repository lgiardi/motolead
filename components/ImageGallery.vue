<template>
  <div class="relative w-full image-gallery-v2">
    <!-- Desktop: Layout a griglia stile Airbnb -->
    <div v-if="images.length > 0" class="hidden md:block relative w-full rounded-2xl overflow-hidden" :style="{ height: height }">
      <div class="grid grid-cols-4 grid-rows-2 gap-2 h-full">
        <!-- Immagine principale grande (sinistra, 2x2) -->
        <div 
          v-if="images[0]"
          class="col-span-2 row-span-2 relative cursor-pointer group"
          @click="images[0] && openImageModal(images[0], 0)"
        >
          <img 
            :src="images[0]" 
            :alt="`Immagine principale`"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            draggable="false"
            loading="eager"
            decoding="async"
            fetchpriority="high"
          />
          <div v-if="images.length > 5" class="absolute bottom-4 right-4 bg-white px-4 py-2 rounded-lg shadow-lg font-medium text-sm">
            Mostra tutte le foto
          </div>
        </div>

        <!-- Immagine 2 (top-right) -->
        <div 
          v-if="images[1]"
          class="col-span-1 row-span-1 relative cursor-pointer group overflow-hidden"
          @click="openImageModal(images[1], 1)"
        >
          <img 
            :src="images[1]" 
            :alt="`Immagine 2`"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            draggable="false"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </div>

        <!-- Immagine 3 (top-right, seconda) -->
        <div 
          v-if="images[2]"
          class="col-span-1 row-span-1 relative cursor-pointer group overflow-hidden"
          @click="openImageModal(images[2], 2)"
        >
          <img 
            :src="images[2]" 
            :alt="`Immagine 3`"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            draggable="false"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </div>

        <!-- Immagine 4 (bottom-right, prima) -->
        <div 
          v-if="images[3]"
          class="col-span-1 row-span-1 relative cursor-pointer group overflow-hidden"
          @click="openImageModal(images[3], 3)"
        >
          <img 
            :src="images[3]" 
            :alt="`Immagine 4`"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            draggable="false"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
        </div>

        <!-- Immagine 5 o overlay "Mostra tutte" (bottom-right, seconda) -->
        <div 
          v-if="images[4]"
          class="col-span-1 row-span-1 relative cursor-pointer group overflow-hidden"
          @click="openImageModal(images[4], 4)"
        >
          <img 
            :src="images[4]" 
            :alt="`Immagine 5`"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            draggable="false"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
          />
          <!-- Overlay scuro se ci sono più di 5 immagini -->
          <div 
            v-if="images.length > 5"
            class="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center"
          >
            <span class="text-white font-semibold text-lg">+{{ images.length - 5 }}</span>
          </div>
        </div>
      </div>

      <!-- Numero Immagini (top-right) -->
      <div class="absolute top-4 right-4 bg-white bg-opacity-90 text-gray-800 px-3 py-1.5 rounded-full text-sm font-medium z-20 shadow-md">
        {{ images.length }} foto
      </div>
    </div>

    <!-- Mobile: Carousel con swipe -->
    <div v-if="images.length > 0" class="md:hidden relative w-full overflow-hidden" :style="{ height: height }">
      <div 
        ref="mobileContainer"
        class="relative w-full h-full"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
      >
        <div 
          ref="mobileImagesContainer"
          class="flex h-full transition-transform duration-300 ease-out"
          :style="{ 
            transform: `translateX(-${mobileCurrentIndex * 100}%)`,
            transition: isDragging ? 'none' : 'transform 0.3s ease-out'
          }"
        >
          <div 
            v-for="(image, index) in images" 
            :key="index"
            class="w-full flex-shrink-0 h-full relative"
          >
            <img 
              :src="image" 
              :alt="`Immagine ${index + 1} di ${images.length}`"
              class="w-full h-full object-contain bg-gray-100"
              draggable="false"
              @click="openImageModal(image, index)"
              :loading="index === mobileCurrentIndex ? 'eager' : 'lazy'"
              decoding="async"
              :fetchpriority="index === mobileCurrentIndex ? 'high' : 'low'"
            />
          </div>
        </div>
      </div>

      <!-- Numero Immagini (mobile) -->
      <div class="absolute bottom-4 left-4 bg-black bg-opacity-60 text-white px-3 py-1.5 rounded-full text-sm font-medium z-20">
        {{ mobileCurrentIndex + 1 }} / {{ images.length }}
      </div>

      <!-- Navigation Arrows (mobile) -->
      <button 
        v-if="images.length > 1 && mobileCurrentIndex > 0"
        @click="previousMobileImage"
        class="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-90 text-gray-800 p-2 rounded-full shadow-lg z-20"
        aria-label="Immagine precedente"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
        </svg>
      </button>
      <button 
        v-if="images.length > 1 && mobileCurrentIndex < images.length - 1"
        @click="nextMobileImage"
        class="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-90 text-gray-800 p-2 rounded-full shadow-lg z-20"
        aria-label="Immagine successiva"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
      </button>

      <!-- Dots Indicator (mobile) -->
      <div 
        v-if="images.length > 1" 
        class="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-20"
      >
        <button 
          v-for="(_, index) in images.length" 
          :key="index"
          @click="goToMobileImage(index)"
          :class="[
            'w-2 h-2 rounded-full transition-all',
            mobileCurrentIndex === index 
              ? 'bg-white w-6' 
              : 'bg-white bg-opacity-50'
          ]"
          :aria-label="`Vai all'immagine ${index + 1}`"
        ></button>
      </div>
    </div>

    <!-- Fallback se non ci sono immagini -->
    <div v-else class="relative w-full rounded-2xl overflow-hidden bg-gray-200" :style="{ height: height }">
      <div class="w-full h-full flex items-center justify-center">
        <div class="text-center">
          <div class="text-6xl mb-4">🏍️</div>
          <p class="text-gray-600">Nessuna immagine disponibile</p>
        </div>
      </div>
    </div>

    <!-- Thumbnail Gallery (Desktop) - Opzionale, sotto la gallery principale -->
    <div v-if="showThumbnails && images.length > 5" class="hidden md:block mt-4">
      <div class="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
        <button
          v-for="(image, index) in images"
          :key="index"
          @click="openImageModal(image, index)"
          :class="[
            'flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all',
            'hover:border-[#90c149]'
          ]"
          :aria-label="`Vai all'immagine ${index + 1}`"
        >
          <img 
            :src="image" 
            :alt="`Thumbnail ${index + 1}`"
            class="w-full h-full object-cover"
            draggable="false"
            loading="lazy"
            decoding="async"
          />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Props {
  images: string[]
  initialIndex?: number
  height?: string
  showNavigation?: boolean
  showDots?: boolean
  autoPlay?: boolean
  autoPlayInterval?: number
  showThumbnails?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  initialIndex: 0,
  height: '500px',
  showNavigation: true,
  showDots: true,
  autoPlay: false,
  autoPlayInterval: 3000,
  showThumbnails: false
})

const emit = defineEmits<{
  'image-click': [image: string, index: number]
  'index-change': [index: number]
}>()

// Mobile carousel state
const mobileCurrentIndex = ref(props.initialIndex)
const mobileContainer = ref<HTMLElement | null>(null)
const mobileImagesContainer = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const touchStartX = ref(0)
const touchStartY = ref(0)
const startTranslateX = ref(0)

// Touch handling per mobile
const handleTouchStart = (e: TouchEvent) => {
  const touch = e.touches?.[0]
  if (touch) {
    touchStartX.value = touch.clientX
    touchStartY.value = touch.clientY
    isDragging.value = true
  }
}

const handleTouchMove = (e: TouchEvent) => {
  if (!isDragging.value) return
  const touch = e.touches?.[0]
  if (touch) {
    const diffX = touch.clientX - touchStartX.value
    const diffY = touch.clientY - touchStartY.value
    
    // Solo se è uno swipe orizzontale
    if (Math.abs(diffX) > Math.abs(diffY)) {
      e.preventDefault()
    }
  }
}

const handleTouchEnd = (e: TouchEvent) => {
  if (!isDragging.value) return
  isDragging.value = false
  
  const touch = e.changedTouches?.[0]
  if (!touch) return
  
  const diffX = touch.clientX - touchStartX.value
  const diffY = touch.clientY - touchStartY.value
  
  // Solo se è uno swipe orizzontale significativo
  if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
    if (diffX > 0 && mobileCurrentIndex.value > 0) {
      previousMobileImage()
    } else if (diffX < 0 && mobileCurrentIndex.value < props.images.length - 1) {
      nextMobileImage()
    }
  }
}

// Mobile navigation
const previousMobileImage = () => {
  if (mobileCurrentIndex.value > 0) {
    mobileCurrentIndex.value--
    emitIndexChange()
  }
}

const nextMobileImage = () => {
  if (mobileCurrentIndex.value < props.images.length - 1) {
    mobileCurrentIndex.value++
    emitIndexChange()
  }
}

const goToMobileImage = (index: number) => {
  mobileCurrentIndex.value = index
  emitIndexChange()
}

const openImageModal = (image: string, index: number) => {
  emit('image-click', image, index)
  emit('index-change', index)
}

const emitIndexChange = () => {
  emit('index-change', mobileCurrentIndex.value)
}
</script>

<style scoped>
/* Scrollbar styling per thumbnails */
.scrollbar-thin::-webkit-scrollbar {
  height: 6px;
}

.scrollbar-thin::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 10px;
}

.scrollbar-thin::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 10px;
}

.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>
