import { requireSuperadmin } from '~/server/utils/adminAuth'
import { syncHondaVenditaConcessionariMoto } from '~/server/utils/syncHondaVenditaConcessionariMoto'

/**
 * Collega in `moto_concessionari` tutte le moto marca Honda ai concessionari che:
 * - hanno almeno una sede con `offre_vendita` (non solo assistenza)
 * - vendono Honda (`marche_config.vendita` o liste legacy ufficiali/selezionate)
 *
 * Usa la stessa logica di sync marche: passa tutte le marche del dealer per non rimuovere altri brand.
 */
export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const result = await syncHondaVenditaConcessionariMoto()
  return result
})
