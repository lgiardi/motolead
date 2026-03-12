import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { createError, defineEventHandler, getHeader, readMultipartFormData } from 'h3'
import { getSupabaseAuthClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  try {
    // Verifica autenticazione
    const authHeader = getHeader(event, 'authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Token di autenticazione mancante'
      })
    }

    const token = authHeader.split(' ')[1]
    const supabase = getSupabaseAuthClient(token)

    // Verifica token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Token non valido'
      })
    }

    // Leggi il file multipart
    const formData = await readMultipartFormData(event)
    console.log('📤 Upload servizio - FormData ricevuto:', formData?.length || 0)
    
    if (!formData || formData.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Nessun file fornito'
      })
    }

    const file = formData[0]
    console.log('📤 File ricevuto:', file?.filename, 'Tipo:', file?.type, 'Dimensione:', file?.data?.length || 0, 'bytes')
    
    if (!file.data || !file.filename) {
      throw createError({
        statusCode: 400,
        statusMessage: 'File non valido'
      })
    }

    // Valida tipo file (mime o estensione)
    const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/pjpeg', 'image/jfif'])
    const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp'])
    const fileType = (file.type || '').toLowerCase()
    const rawExtension = file.filename.split('.').pop()
    const extension = (rawExtension || '').toLowerCase()
    const isAllowedByType = fileType && allowedTypes.has(fileType)
    const isAllowedByExt = extension && allowedExtensions.has(extension)
    if (!isAllowedByType && !isAllowedByExt) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Tipo file non supportato. Usa JPG, PNG o WebP'
      })
    }

    // Valida dimensione file (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.data.length > maxSize) {
      throw createError({
        statusCode: 400,
        statusMessage: 'File troppo grande. Dimensione massima: 5MB'
      })
    }

    // Crea directory se non esiste
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'servizi')
    console.log('📁 Upload directory:', uploadDir)
    
    if (!existsSync(uploadDir)) {
      console.log('📁 Creo directory:', uploadDir)
      await mkdir(uploadDir, { recursive: true })
    }

    // Genera nome file unico
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 8)
    const safeExtension = extension || 'jpg'
    const filename = `servizio_${timestamp}_${randomString}.${safeExtension}`
    const filepath = join(uploadDir, filename)
    
    console.log('💾 Salvo file:', filepath)

    // Salva file
    await writeFile(filepath, file.data)
    console.log('✅ File salvato con successo')

    // Restituisci URL pubblico
    const publicUrl = `/uploads/servizi/${filename}`
    console.log('🔗 URL pubblico:', publicUrl)

    return {
      success: true,
      url: publicUrl,
      filename: filename
    }

  } catch (error) {
    console.error('❌ Errore upload servizio:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel caricamento del file',
      data: error.message
    })
  }
})











