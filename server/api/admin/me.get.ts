import { requireSuperadmin } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  const { user } = await requireSuperadmin(event)
  return { email: user?.email ?? null, ok: true }
})
