<template>
  <div class="w-full h-full relative">
    <div 
      ref="mapContainer" 
      class="w-full h-full min-h-[400px] rounded-lg"
      style="z-index: 1;"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

interface Concessionario {
  _id?: string
  id?: string
  nome?: string
  nome_concessionario?: string
  ragione_sociale?: string
  indirizzo_completo?: string
  coordinate_lat?: number | null
  coordinate_lng?: number | null
  citta?: string
  provincia?: string
  rating_medio?: number | null
  numero_recensioni?: number | null
}

const props = defineProps<{
  concessionari: Concessionario[]
}>()

const mapContainer = ref<HTMLElement | null>(null)
let map: any = null
let markers: any[] = []

onMounted(async () => {
  if (typeof window === 'undefined') return
  
  // Import dinamico di Leaflet (solo lato client)
  const Lmod: any = await import('leaflet')
  const L: any = Lmod?.default ?? Lmod
  
  if (!mapContainer.value) return
  
  // Inizializza la mappa centrata sull'Italia
  map = L.map(mapContainer.value, {
    center: [41.9028, 12.4964], // Centro Italia
    zoom: 6,
    zoomControl: true
  })
  
  // Aggiungi tile layer OpenStreetMap
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map)
  
  // Aggiungi marker per ogni concessionario
  updateMarkers()
})

watch(() => props.concessionari, () => {
  if (map) {
    updateMarkers()
  }
}, { deep: true })

const updateMarkers = async () => {
  if (typeof window === 'undefined' || !map) return
  
  const Lmod: any = await import('leaflet')
  const L: any = Lmod?.default ?? Lmod
  
  // Rimuovi marker esistenti
  markers.forEach(marker => {
    map.removeLayer(marker)
  })
  markers = []
  
  // Filtra concessionari con coordinate valide
  const concessionariConCoordinate = props.concessionari.filter(c => 
    c.coordinate_lat && c.coordinate_lng && 
    !isNaN(Number(c.coordinate_lat)) && !isNaN(Number(c.coordinate_lng))
  )
  
  if (concessionariConCoordinate.length === 0) return
  
  // Crea marker per ogni concessionario
  const bounds: any[] = []
  
  concessionariConCoordinate.forEach(concessionario => {
    const lat = Number(concessionario.coordinate_lat)
    const lng = Number(concessionario.coordinate_lng)
    
    // Nome del concessionario
    const nome = concessionario.nome_concessionario || concessionario.nome || concessionario.ragione_sociale || 'Concessionario'
    
    // Indirizzo completo dalla cache Google Places
    const indirizzo = concessionario.indirizzo_completo || 
      `${concessionario.citta || ''}${concessionario.provincia ? ', ' + concessionario.provincia : ''}`.trim()
    
    // Rating e recensioni
    const rating = concessionario.rating_medio ? `⭐ ${concessionario.rating_medio.toFixed(1)}` : ''
    const recensioni = concessionario.numero_recensioni ? `(${concessionario.numero_recensioni} recensioni)` : ''
    
    // Popup content
    const popupContent = `
      <div style="min-width: 200px;">
        <h3 style="font-weight: bold; margin-bottom: 8px; font-size: 16px;">${nome}</h3>
        ${indirizzo ? `<p style="margin: 4px 0; color: #666; font-size: 14px;">${indirizzo}</p>` : ''}
        ${rating ? `<p style="margin: 4px 0; font-size: 14px;">${rating} ${recensioni}</p>` : ''}
      </div>
    `
    
    // Crea marker personalizzato
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          background-color: #90c149;
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 3px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">
          <div style="
            transform: rotate(45deg);
            color: white;
            font-weight: bold;
            text-align: center;
            line-height: 24px;
            font-size: 14px;
          ">🏪</div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 30]
    })
    
    const marker = L.marker([lat, lng], { icon })
      .addTo(map)
      .bindPopup(popupContent)
    
    markers.push(marker)
    bounds.push([lat, lng])
  })
  
  // Adatta la vista per mostrare tutti i marker
  if (bounds.length > 0) {
    if (bounds.length === 1) {
      map.setView(bounds[0], 13)
    } else {
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }
}

onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
  markers = []
})
</script>

<style>
/* Fix per i marker personalizzati */
.custom-marker {
  background: transparent !important;
  border: none !important;
}
</style>
