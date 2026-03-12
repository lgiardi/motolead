/**
 * Sync immagini: cartelle downloaded-images → Supabase moto
 * Matching dinamico per token (modello+allestimento) senza alias manuali
 *
 * Uso: node scripts/sync-ducati-images.mjs --brand Honda
 */
import fs from 'fs/promises'
import path from 'path'
import { createClient } from '@supabase/supabase-js'

const getArgValue = (name) => {
  const idx = process.argv.indexOf(name)
  if (idx === -1) return null
  return process.argv[idx + 1] || null
}
const BRAND = getArgValue('--brand') || 'Ducati'
const BASE_URL = 'https://cdn.prontomoto.it/images'
const ROOT = process.cwd()
const IMAGES_DIR = path.join(ROOT, 'downloaded-images')
const ENV_PATH = path.join(ROOT, '.env')

const loadEnv = async () => {
  const content = await fs.readFile(ENV_PATH, 'utf8')
  const lines = content.split(/\r?\n/)
  const env = {}
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const value = trimmed.slice(idx + 1).trim()
    env[key] = value
  }
  return env
}

/** Tokenizza: "ADV 350" e "ADV350" → ["adv","350"], "CB 1000 R" → ["cb","1000","r"] */
const tokenize = (s) => {
  const lower = String(s || '').toLowerCase()
  return lower
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

const normalizeKey = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const isYearToken = (token) => /^\d{2,4}$/.test(token)

const parseFolderName = (folderName) => {
  if (!folderName.startsWith(`${BRAND}_`)) return null
  const raw = folderName.slice(BRAND.length + 1)
  const tokens = raw.split('_').filter(Boolean)

  const yearTokens = []
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const token = tokens[i]
    if (!isYearToken(token)) break
    yearTokens.unshift(token)
    if (yearTokens.length === 2) break
  }

  const baseTokens = tokens.slice(0, tokens.length - yearTokens.length)
  const baseName = baseTokens.join(' ').trim()

  let yearsPart = ''
  if (yearTokens.length === 1) yearsPart = ` (${yearTokens[0]})`
  else if (yearTokens.length === 2) yearsPart = ` (${yearTokens[0]} - ${yearTokens[1]})`

  return {
    baseName,
    fullAllestimento: `${baseName}${yearsPart}`.trim(),
    yearTokens,
    folderTokens: tokenize(baseName)
  }
}

const listFolders = async () => {
  const entries = await fs.readdir(IMAGES_DIR, { withFileTypes: true })
  return entries
    .filter((entry) => entry.isDirectory() && entry.name.startsWith(`${BRAND}_`))
    .map((entry) => entry.name)
}

const listImages = async (folderName) => {
  const dir = path.join(IMAGES_DIR, folderName)
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(jpg|jpeg|png|webp)$/i.test(name))
    .sort((a, b) => a.localeCompare(b))

  if (files.length === 0) return { coverUrl: null, galleryUrls: [] }

  const coverFile = files.find((name) => /cover/i.test(name)) || files[0]
  const galleryFiles = files.filter((name) => name !== coverFile)

  const toUrl = (name) => `${BASE_URL}/${folderName}/${name}`
  return {
    coverUrl: toUrl(coverFile),
    galleryUrls: galleryFiles.map(toUrl)
  }
}

/**
 * Matching dinamico: folder tokens vs moto (modello + allestimento)
 * Punteggio = overlap token / lunghezza cartella
 */
const scoreMoto = (parsed, moto) => {
  const motoText = [moto.modello, moto.allestimento].filter(Boolean).join(' ')
  const motoTokens = new Set(tokenize(motoText))
  const folderTokens = parsed.folderTokens
  if (folderTokens.length === 0) return 0

  let match = 0
  for (const t of folderTokens) {
    if (motoTokens.has(t)) match++
    else {
      const found = [...motoTokens].some((m) => m.includes(t) || t.includes(m))
      if (found) match += 0.5
    }
  }
  let score = match / folderTokens.length

  for (const y of parsed.yearTokens) {
    if (motoText.includes(y)) score += 0.2
  }

  const modNorm = normalizeKey(moto.modello || '')
  const baseNorm = normalizeKey(parsed.baseName)
  if (baseNorm === modNorm || baseNorm.startsWith(modNorm) || modNorm.startsWith(baseNorm)) score += 0.3
  return score
}

const LIMIT = Number(getArgValue('--limit') || '0')
const DRY_RUN = process.argv.includes('--dry-run')
const MIN_SCORE = 0.5

const main = async () => {
  const env = await loadEnv()
  const supabaseUrl = env.NUXT_PUBLIC_SUPABASE_URL
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    throw new Error('SUPABASE url/key mancanti in .env')
  }

  const supabase = createClient(supabaseUrl, serviceKey)
  const { data: motos, error } = await supabase
    .from('moto')
    .select('id, marca, modello, allestimento')
    .eq('marca', BRAND)

  if (error) throw error

  const folders = await listFolders()
  const updatesMap = new Map() // id -> { item, score } per evitare sovrascritture
  const skipped = []

  for (const folder of folders) {
    const parsed = parseFolderName(folder)
    if (!parsed || !parsed.baseName) {
      skipped.push({ folder, reason: 'parse' })
      continue
    }

    const scored = (motos || []).map((m) => ({ moto: m, score: scoreMoto(parsed, m) }))
    scored.sort((a, b) => b.score - a.score)
    const best = scored[0]

    if (!best || best.score < MIN_SCORE) {
      skipped.push({ folder, reason: 'nessun-match', bestScore: best?.score })
      continue
    }

    const targetMotos = scored
      .filter((s) => s.score >= MIN_SCORE && s.score >= best.score - 0.05)
      .map((t) => t.moto)

    const { coverUrl, galleryUrls } = await listImages(folder)
    if (!coverUrl) {
      skipped.push({ folder, reason: 'no-images' })
      continue
    }

    for (const target of targetMotos) {
      const item = {
        id: target.id,
        folder,
        modello: target.modello,
        allestimento: parsed.fullAllestimento,
        immagine_copertina: coverUrl,
        immagini_gallery: galleryUrls
      }
      const existing = updatesMap.get(target.id)
      if (!existing || best.score > existing.score) {
        updatesMap.set(target.id, { item, score: best.score })
      }
    }

    if (LIMIT > 0 && updatesMap.size >= LIMIT) break
  }

  const updates = [...updatesMap.values()].map((v) => v.item)

  if (DRY_RUN) {
    console.log(`🔍 [DRY-RUN] ${BRAND}: ${updates.length} moto da aggiornare`)
  } else {
    for (const item of updates) {
      const { error: updateError } = await supabase
        .from('moto')
        .update({
          immagine_copertina: item.immagine_copertina,
          immagini_gallery: item.immagini_gallery,
          allestimento: item.allestimento
        })
        .eq('id', item.id)
      if (updateError) {
        skipped.push({ folder: item.folder, reason: updateError.message })
      }
    }
    console.log(`✅ ${BRAND}: aggiornate ${updates.length} moto`)
  }
  if (skipped.length > 0) {
    console.log(`⚠️ ${BRAND}: elementi saltati`)
    skipped.forEach((s) => console.log(`- ${s.folder}: ${s.reason}${s.bestScore != null ? ` (score ${s.bestScore.toFixed(2)})` : ''}`))
  }
}

main().catch((err) => {
  console.error('❌ Errore:', err?.message || err)
  process.exit(1)
})
