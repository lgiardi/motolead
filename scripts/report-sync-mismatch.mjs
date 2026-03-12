/**
 * Report: confronta cartelle downloaded-images con modelli in DB
 * Mostra mismatch e suggerisce alias per model-aliases.json
 *
 * Uso: node scripts/report-sync-mismatch.mjs --brand Honda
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
const ROOT = process.cwd()
const IMAGES_DIR = path.join(ROOT, 'downloaded-images')
const ENV_PATH = path.join(ROOT, '.env')
const ALIASES_PATH = path.join(ROOT, 'scripts', 'model-aliases.json')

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
    yearsPart
  }
}

const listFolders = async () => {
  try {
    const entries = await fs.readdir(IMAGES_DIR, { withFileTypes: true })
    return entries
      .filter((e) => e.isDirectory() && e.name.startsWith(`${BRAND}_`))
      .map((e) => e.name)
  } catch {
    return []
  }
}

const similarity = (a, b) => {
  const an = normalizeKey(a)
  const bn = normalizeKey(b)
  if (an === bn) return 1
  if (an.includes(bn) || bn.includes(an)) return 0.8
  let matches = 0
  const longer = an.length > bn.length ? an : bn
  const shorter = an.length > bn.length ? bn : an
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++
  }
  return matches / longer.length
}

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
  const models = Array.from(new Set((motos || []).map((m) => m.modello).filter(Boolean)))

  const folders = await listFolders()
  console.log(`\n📊 Report sync: ${BRAND}`)
  console.log(`   Cartelle: ${folders.length}`)
  console.log(`   Modelli in DB: ${models.length}\n`)
  console.log('Modelli presenti in DB:')
  models.sort().forEach((m) => console.log(`   - ${m}`))
  console.log('')

  const missing = []
  const matched = []

  for (const folder of folders) {
    const parsed = parseFolderName(folder)
    if (!parsed || !parsed.baseName) {
      missing.push({ folder, baseName: '-', reason: 'parse-error' })
      continue
    }

    const baseNorm = normalizeKey(parsed.baseName)
    const found = models.find((m) => {
      const mn = normalizeKey(m)
      return baseNorm.startsWith(mn) || mn.startsWith(baseNorm) || baseNorm.includes(mn) || mn.includes(baseNorm)
    })

    if (found) {
      matched.push({ folder, baseName: parsed.baseName, model: found })
    } else {
      const suggestions = models
        .map((m) => ({ model: m, score: similarity(parsed.baseName, m) }))
        .filter((s) => s.score > 0.2)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
      missing.push({
        folder,
        baseName: parsed.baseName,
        reason: 'modello-non-trovato',
        suggestions: suggestions.map((s) => s.model)
      })
    }
  }

  if (matched.length > 0) {
    console.log('✅ Cartelle con match:')
    matched.forEach((m) => console.log(`   ${m.folder} → ${m.model}`))
    console.log('')
  }

  if (missing.length > 0) {
    console.log('⚠️ Cartelle senza match (da aggiungere in model-aliases.json):')
    const aliasesToAdd = {}
    missing.forEach((m) => {
      const sugg = m.suggestions?.length ? `  (suggeriti: ${m.suggestions.join(', ')})` : ''
      console.log(`   ${m.folder}`)
      console.log(`      baseName: "${m.baseName}"`)
      if (m.suggestions?.length) {
        console.log(`      → Aggiungi alias: "${m.baseName}": "${m.suggestions[0]}"`)
        aliasesToAdd[m.baseName] = m.suggestions[0]
      }
      console.log('')
    })

    if (Object.keys(aliasesToAdd).length > 0 && getArgValue('--write') === '1') {
      let aliases = {}
      try {
        aliases = JSON.parse(await fs.readFile(ALIASES_PATH, 'utf8'))
      } catch {}
      if (!aliases[BRAND]) aliases[BRAND] = {}
      Object.assign(aliases[BRAND], aliasesToAdd)
      await fs.writeFile(ALIASES_PATH, JSON.stringify(aliases, null, 2) + '\n')
      console.log('📝 Alias scritti in scripts/model-aliases.json')
    } else if (Object.keys(aliasesToAdd).length > 0) {
      console.log('💡 Per scrivere gli alias automaticamente: node scripts/report-sync-mismatch.mjs --brand ' + BRAND + ' --write 1\n')
    }
  }
}

main().catch((err) => {
  console.error('❌ Errore:', err?.message || err)
  process.exit(1)
})
