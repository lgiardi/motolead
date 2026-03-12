/**
 * Aggiorna logo_marca nella tabella marche: cdn.prontomoto.it/brand/
 * Legge i nomi file (con estensione) dalla cartella brand locale
 *
 * Uso: node scripts/run-update-marche-logo.mjs [--brand-dir ./brand]
 */
import fs from 'fs/promises'
import path from 'path'
import { createClient } from '@supabase/supabase-js'

const getArgValue = (name) => {
  const idx = process.argv.indexOf(name)
  return idx >= 0 ? process.argv[idx + 1] || null : null
}

const ROOT = process.cwd()
const ENV_PATH = path.join(ROOT, '.env')
const BRAND_DIR = path.resolve(ROOT, getArgValue('--brand-dir') || 'brand')

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')

const loadEnv = async () => {
  const content = await fs.readFile(ENV_PATH, 'utf8')
  const env = {}
  for (const line of content.split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const idx = t.indexOf('=')
    if (idx === -1) continue
    env[t.slice(0, idx).trim()] = t.slice(idx + 1).trim()
  }
  return env
}

const main = async () => {
  const env = await loadEnv()
  const url = env.NUXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Variabili Supabase mancanti in .env')

  let entries = []
  try {
    entries = await fs.readdir(BRAND_DIR, { withFileTypes: true })
  } catch (e) {
    throw new Error(`Cartella brand non trovata: ${BRAND_DIR}\nUsa: --brand-dir /path/to/brand`)
  }

  const files = entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((n) => /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(n))

  if (!files.length) {
    throw new Error(`Nessun file immagine in ${BRAND_DIR}`)
  }

  const filesByBase = new Map()
  for (const f of files) {
    const base = path.basename(f, path.extname(f)).toLowerCase()
    filesByBase.set(base, f)
  }

  const supabase = createClient(url, key)
  const { data: rows, error } = await supabase
    .from('marche')
    .select('marca, logo_marca')

  if (error) throw error
  const base = 'https://cdn.prontomoto.it/brand/'
  let updated = 0
  let skipped = 0

  for (const row of rows) {
    const currentFilename = row.logo_marca?.includes('/')
      ? row.logo_marca.split('/').pop()
      : row.logo_marca || ''
    const baseName = currentFilename ? path.basename(currentFilename, path.extname(currentFilename)).toLowerCase() : ''
    let filename = baseName ? filesByBase.get(baseName) : null
    if (!filename) {
      const slug = slugify(row.marca)
      const match = [...filesByBase.entries()].find(([k]) =>
        k.includes(slug) || slug.includes(k) || k.replace(/^logo_?|-/g, '').includes(slug.replace(/-/g, ''))
      )
      filename = match ? match[1] : null
    }
    if (!filename) {
      skipped++
      console.log(`Skip ${row.marca}: nessun file corrispondente`)
      continue
    }
    const newUrl = base + filename
    if (newUrl === row.logo_marca) continue
    const { error: updErr } = await supabase
      .from('marche')
      .update({ logo_marca: newUrl })
      .eq('marca', row.marca)
    if (updErr) {
      console.error(`Errore ${row.marca}:`, updErr.message)
    } else {
      updated++
      console.log(`OK ${row.marca}: ${newUrl}`)
    }
  }
  console.log(`\nAggiornate ${updated} righe, saltate ${skipped}.`)
}

main().catch((err) => {
  console.error('Errore:', err.message)
  process.exit(1)
})
