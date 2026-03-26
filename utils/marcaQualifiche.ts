/** Qualifiche marchio: vendita vs assistenza (condiviso UI admin e allineato al server). */

export const QUALIFICHE_VENDITA_VALORI = [
  'ufficiale',
  'rivenditore_selezionato',
  'rivenditore'
] as const

export const QUALIFICHE_ASSISTENZA_VALORI = [
  'officina_autorizzata',
  'officina_non_autorizzata'
] as const

export type QualificaVendita = (typeof QUALIFICHE_VENDITA_VALORI)[number]
export type QualificaAssistenza = (typeof QUALIFICHE_ASSISTENZA_VALORI)[number]

export const QUALIFICHE_VENDITA_SET = new Set<string>(QUALIFICHE_VENDITA_VALORI)
export const QUALIFICHE_ASSISTENZA_SET = new Set<string>(QUALIFICHE_ASSISTENZA_VALORI)

export const QUALIFICHE_VENDITA_UI = [
  { value: 'ufficiale', label: 'Ufficiale', hint: 'Vendita — rete ufficiale / siti del marchio' },
  { value: 'rivenditore_selezionato', label: 'Rivenditore selezionato', hint: 'Vendita — rete selezionati' },
  { value: 'rivenditore', label: 'Rivenditore', hint: 'Vendita — non in elenco siti ufficiali' }
] as const

export const QUALIFICHE_ASSISTENZA_UI = [
  { value: 'officina_autorizzata', label: 'Officina autorizzata', hint: 'Solo assistenza — laboratorio autorizzato dal marchio' },
  { value: 'officina_non_autorizzata', label: 'Officina non autorizzata', hint: 'Solo assistenza — officina sul marchio senza mandato' }
] as const

export const QUALIFICHE_MARCA = [
  ...QUALIFICHE_VENDITA_VALORI,
  ...QUALIFICHE_ASSISTENZA_VALORI
] as const

export type QualificaMarca = (typeof QUALIFICHE_MARCA)[number]

export const TUTTE_QUALIFICHE_OK = new Set<string>(QUALIFICHE_MARCA)
