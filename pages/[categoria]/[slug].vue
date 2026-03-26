<template>
  <SchedaPage
    :moto="moto"
    :loading="loading"
    :error="errorMsg"
    :back-url="backUrl"
    :categoria-slug="String(route.params.categoria)"
  />
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { titoloSidebarH1 } from '~/utils/schedaTitoli'

const route = useRoute()

const moto = ref<any>(null)
const loading = ref(true)
const errorMsg = ref<string | null>(null)

const backUrl = computed(() => {
  const cat = route.params.categoria as string
  return `/${cat}`
})

const categoriaSlug = computed(() => String(route.params.categoria))

async function loadMotoScheda () {
  loading.value = true
  errorMsg.value = null
  try {
    const geo =
      typeof window !== 'undefined'
        ? (
            localStorage.getItem('selectedProvincia')
            || localStorage.getItem('selectedCitta')
            || localStorage.getItem('citta_selezionata')
            || ''
          )
        : ''
    const motoId = route.query.id as string | undefined
    const response = await $fetch('/api/motos/by-slug', {
      method: 'POST',
      body: {
        categoria: route.params.categoria,
        slug: route.params.slug,
        provincia: geo || undefined,
        citta: geo || undefined,
        id: motoId || undefined
      }
    })
    if ((response as any)?.error) {
      errorMsg.value = (response as any).message || 'Moto non trovata'
      moto.value = null
      return
    }
    moto.value = response
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Errore nel caricamento della moto'
    moto.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadMotoScheda()
})

// Stesso `[slug].vue`: senza watch, navigando tra moto (stesso layout) Vue riusa il componente e resta la scheda precedente.
watch(
  () => [
    route.params.categoria,
    route.params.slug,
    route.query.id
  ].join('|'),
  () => {
    loadMotoScheda()
  }
)

// SEO dinamico
useHead(() => {
  if (!moto.value) return {}
  const geoLabel = (moto.value.provinciaSelezionata || moto.value.cittaSelezionata || '').toString().trim()
  const title = `${titoloSidebarH1(moto.value.marca, moto.value.modello, geoLabel || null)} | ProntoMoto`
  const description = `Confronta le offerte dei rivenditori per la ${moto.value.marca} ${moto.value.modello} nuova${geoLabel ? ' in ' + geoLabel : ''}. Pronta consegna, promozioni e preventivi in un click.`
  const image = moto.value.immagineCopertina || ''
  const dealers = moto.value.concessionari || []
  const prezzi = dealers.map((d: any) => d.prezzo_speciale || moto.value.prezzo).filter(Boolean)
  const lowPrice = prezzi.length ? Math.min(...prezzi) : moto.value.prezzo
  const highPrice = prezzi.length ? Math.max(...prezzi) : moto.value.prezzo

  return {
    title,
    meta: [
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: image },
      { property: 'og:type', content: 'product' },
      { property: 'og:locale', content: 'it_IT' }
    ],
    script: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.prontomoto.it/' },
            { '@type': 'ListItem', position: 2, name: moto.value.categoria },
            ...(geoLabel ? [{ '@type': 'ListItem', position: 3, name: geoLabel }] : []),
            { '@type': 'ListItem', position: geoLabel ? 4 : 3, name: `${moto.value.marca} ${moto.value.modello}` }
          ]
        })
      },
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: `${moto.value.marca} ${moto.value.modello}`,
          brand: { '@type': 'Brand', name: moto.value.marca },
          image: image,
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'EUR',
            lowPrice: String(lowPrice || ''),
            highPrice: String(highPrice || ''),
            offerCount: dealers.length,
            availability: 'https://schema.org/InStock',
            ...(geoLabel ? { areaServed: { '@type': 'AdministrativeArea', name: geoLabel } } : {})
          }
        })
      }
    ]
  }
})
</script>
