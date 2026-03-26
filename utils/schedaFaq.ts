/**
 * FAQ automatiche per scheda confronto offerte (marca, modello, geo, prezzo, scooter vs moto).
 */
import { formatMarcaTitolo, titoloMotoScheda, geoSuffixTitolo } from '~/utils/schedaTitoli'

/** True se la scheda è in categoria scooter (slug URL o nome DB). */
export function isSchedaScooterCategory (
  categoriaSlug: string | undefined | null,
  categoriaNome: string | undefined | null
): boolean {
  const slug = (categoriaSlug || '').toString().trim().toLowerCase()
  if (slug === 'scooter') return true
  const nome = (categoriaNome || '').toString().trim().toLowerCase()
  return nome.startsWith('scooter')
}

export function formatPrezzoSchedaFaq (prezzoMin: number | null | undefined): string {
  if (prezzoMin == null || Number.isNaN(Number(prezzoMin)) || Number(prezzoMin) <= 0) {
    return ''
  }
  const n = Math.round(Number(prezzoMin))
  return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 }).format(n)
}

export type SchedaFaqItem = {
  id: string
  badge: string
  question: string
  answer: string
}

export function buildSchedaFaqItems (opts: {
  marca: string | undefined | null
  modello: string | undefined | null
  geoLabel: string | undefined | null
  prezzoMin: number | null
  isScooter: boolean
}): SchedaFaqItem[] {
  const marcaFmt = formatMarcaTitolo(opts.marca)
  const tm = titoloMotoScheda(opts.marca, opts.modello)
  const geo = (opts.geoLabel || '').toString().trim()
  const geoTail = geoSuffixTitolo(geo || null) // " a Genova" | " in Italia"
  const dove = geo ? `a ${geo}` : 'in Italia'
  const prezzoStr = formatPrezzoSchedaFaq(opts.prezzoMin)
  const prezzoDa = prezzoStr ? `circa ${prezzoStr}€` : ''

  const laVeicolo = opts.isScooter ? 'lo scooter' : 'la moto'
  const ritir = opts.isScooter ? 'ritirato' : 'ritirata'

  const ansPrezzo = prezzoDa
    ? `Il prezzo della ${tm} nuova${geoTail} parte da ${prezzoDa}. Le offerte possono variare in base al concessionario ufficiale, alla disponibilità e agli eventuali bonus inclusi.`
    : `Il prezzo della ${tm} nuova${geoTail} dipende dall’offerta del concessionario. Confronta le proposte in questa pagina: disponibilità e bonus inclusi possono variare.`

  const ansMiglior = prezzoDa
    ? `Attualmente il miglior prezzo disponibile per la ${tm} ${dove} è di ${prezzoDa}, con possibilità di risparmio rispetto al listino grazie a promozioni e offerte dei concessionari ufficiali.`
    : `Il miglior prezzo per la ${tm} ${dove} dipende dall’offerta del momento: confronta i concessionari ufficiali in questa pagina per trovare promozioni e risparmi rispetto al listino.`

  return [
    {
      id: 'prezzo',
      badge: '🔥 1. PREZZO (INTENTO #1)',
      question: `Quanto costa la ${tm} nuova${geoTail}?`,
      answer: ansPrezzo
    },
    {
      id: 'miglior-offerta',
      badge: '💰 2. MIGLIOR OFFERTA',
      question: `Qual è il miglior prezzo per la ${tm} ${dove}?`,
      answer: ansMiglior
    },
    {
      id: 'dove',
      badge: '🏪 3. DOVE COMPRARLA',
      question: `Dove comprare la ${tm} ${dove}?`,
      answer: `Puoi acquistare la ${tm} ${dove} presso concessionari ufficiali ${marcaFmt}. In questa pagina puoi confrontare le offerte disponibili e scegliere quella più conveniente.`
    },
    {
      id: 'disponibilita',
      badge: '🚚 4. DISPONIBILITÀ',
      question: `La ${tm} è disponibile subito ${dove}?`,
      answer: `Alcuni concessionari ${dove} offrono la ${tm} in pronta consegna, mentre altri ${opts.isScooter ? 'esemplari' : 'modelli'} possono essere ordinati con tempi di attesa variabili.`
    },
    {
      id: 'bonus',
      badge: '🎁 5. BONUS',
      question: `Quali bonus sono inclusi nelle offerte della ${tm}?`,
      answer: `Le offerte possono includere bonus come estensione di garanzia, manutenzione gratuita o accessori originali. I bonus variano in base al concessionario.`
    },
    {
      id: 'conviene',
      badge: '⚖️ 6. CONVIENE?',
      question: `Conviene comprare la ${tm} ${dove}?`,
      answer: `Sì, confrontare le offerte dei concessionari ufficiali ${dove} permette di ottenere il miglior prezzo disponibile e eventuali vantaggi aggiuntivi inclusi nell’acquisto.`
    },
    {
      id: 'tempi',
      badge: '⏱️ 7. TEMPI',
      question: `Quanto tempo ci vuole per avere una ${tm} nuova?`,
      answer: `Se disponibile in pronta consegna, ${laVeicolo} può essere ${ritir} in tempi brevi. In caso di ordine, i tempi dipendono dalla disponibilità del modello.`
    },
    {
      id: 'pagamento',
      badge: '💳 8. PAGAMENTO',
      question: `È possibile acquistare la ${tm} a rate?`,
      answer: `Sì, molti concessionari offrono soluzioni di finanziamento con rate mensili variabili in base all’offerta e alle condizioni applicate.`
    }
  ]
}

/** JSON-LD FAQPage (mainEntity) */
export function schedaFaqJsonLd (items: SchedaFaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: it.answer
      }
    }))
  }
}
