/**
 * Titoli SEO / heading per scheda moto (Confronta offerte).
 * Usati in SchedaPage e in useHead della pagina slug.
 */

/** Marca con prima lettera maiuscola; resto minuscolo (es. HONDA → Honda) */
export function formatMarcaTitolo (marca: string | undefined | null): string {
  const m = (marca || '').toString().trim()
  if (!m) return ''
  return m.charAt(0).toUpperCase() + m.slice(1).toLowerCase()
}

/** "Honda SH125i" — modello lasciato come in catalogo */
export function titoloMotoScheda (marca: string | undefined | null, modello: string | undefined | null): string {
  const mar = formatMarcaTitolo(marca)
  const mod = (modello || '').toString().trim()
  return [mar, mod].filter(Boolean).join(' ')
}

/** " a Genova" oppure " in Italia" */
export function geoSuffixTitolo (geoLabel: string | undefined | null): string {
  const g = (geoLabel || '').toString().trim()
  return g ? ` a ${g}` : ' in Italia'
}

/** H1 sidebar */
export function titoloSidebarH1 (
  marca: string | undefined | null,
  modello: string | undefined | null,
  geoLabel: string | undefined | null
): string {
  const tm = titoloMotoScheda(marca, modello)
  return `${tm} nuova${geoSuffixTitolo(geoLabel)}: offerte e prezzi`
}

/** H2 blocco offerte (colonna principale) */
export function titoloOfferteH2 (
  marca: string | undefined | null,
  modello: string | undefined | null,
  geoLabel: string | undefined | null
): string {
  const tm = titoloMotoScheda(marca, modello)
  return `Offerte ${tm}${geoSuffixTitolo(geoLabel)}: prezzi, disponibilità e bonus`
}

/** Sottotitolo sotto H2: stesso messaggio che avevamo (conteggio + zona) */
export function sottotitoloConteggioOfferte (count: number, geoLabel: string | undefined | null): string {
  const g = (geoLabel || '').toString().trim()
  const label = count === 1 ? 'Offerta Attiva' : 'Offerte Attive'
  const dove = g ? `nella zona di ${g}` : 'in Italia'
  return `${count} ${label} ${dove}`
}
