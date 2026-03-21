import { provinciaItalianaToRegione, provinciaItalianaToSigla } from '~/server/utils/italianProvinciaToRegione'

export type ConcessionarioGeoUpdate = {
  via: string | null
  citta: string | null
  provincia: string | null
  cap: string | null
  regione: string | null
  numero_civico: string | null
}

type CacheRow = {
  indirizzo_completo?: string | null
  citta?: string | null
  provincia?: string | null
  cap?: string | null
}

/**
 * Solo campi geografici per UPDATE concessionari (nessun telefono, nome, email).
 */
export function mapGoogleCacheRowToConcessionarioGeo (row: CacheRow): ConcessionarioGeoUpdate {
  const via = row.indirizzo_completo != null && String(row.indirizzo_completo).trim()
    ? String(row.indirizzo_completo).trim()
    : null
  const citta = row.citta != null && String(row.citta).trim()
    ? String(row.citta).trim()
    : null
  const cap = row.cap != null && String(row.cap).trim()
    ? String(row.cap).trim()
    : null
  const provinciaRaw = row.provincia != null && String(row.provincia).trim()
    ? String(row.provincia).trim()
    : null
  const sigla = provinciaItalianaToSigla(provinciaRaw)
  const provincia = sigla || provinciaRaw
  const regione = provinciaItalianaToRegione(provinciaRaw)

  return {
    via,
    citta,
    provincia,
    cap,
    regione,
    numero_civico: null
  }
}
