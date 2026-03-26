import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { requireBearerUser } from '~/server/utils/dealerAuth'
import { listSediForUser } from '~/server/utils/assertSedeDealer'

export default defineEventHandler(async (event) => {
  const user = await requireBearerUser(event)
  const supabase = getSupabaseServiceClient()
  const sedi = await listSediForUser(supabase, user.id)
  return { success: true, sedi }
})
