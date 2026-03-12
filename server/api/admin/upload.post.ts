import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { createError, defineEventHandler, getQuery, readMultipartFormData } from 'h3'
import { requireSuperadmin } from '~/server/utils/adminAuth'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/pjpeg', 'image/jfif'])
const ALLOWED_EXT = new Set(['jpg', 'jpeg', 'png', 'webp'])
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const query = getQuery(event)
  const type = (query.type as string) || ''
  if (type !== 'logo' && type !== 'moto') {
    throw createError({ statusCode: 400, statusMessage: 'Parametro type richiesto: logo o moto' })
  }
  const formData = await readMultipartFormData(event)
  if (!formData || formData.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun file fornito' })
  }
  const filePart = formData.find((p) => p.filename) || formData[0]
  if (!filePart?.data || !filePart.filename) {
    throw createError({ statusCode: 400, statusMessage: 'File non valido' })
  }
  const fileType = (filePart.type || '').toLowerCase()
  const rawExt = filePart.filename.split('.').pop()
  const ext = (rawExt || '').toLowerCase()
  if (!ALLOWED_TYPES.has(fileType) && !ALLOWED_EXT.has(ext)) {
    throw createError({ statusCode: 400, statusMessage: 'Tipo file non supportato. Usa JPG, PNG o WebP' })
  }
  if (filePart.data.length > MAX_SIZE) {
    throw createError({ statusCode: 400, statusMessage: 'File troppo grande. Max 5MB' })
  }
  const subdir = type === 'logo' ? 'marche' : 'moto'
  const uploadDir = join(process.cwd(), 'public', 'uploads', subdir)
  if (!existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true })
  }
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  const filename = `${type}_${timestamp}_${random}.${ext || 'jpg'}`
  const filepath = join(uploadDir, filename)
  await writeFile(filepath, filePart.data)
  const publicUrl = `/uploads/${subdir}/${filename}`
  return { success: true, url: publicUrl, filename }
})
