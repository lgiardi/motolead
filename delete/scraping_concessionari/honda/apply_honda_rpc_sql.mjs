#!/usr/bin/env node
/**
 * Applica una tantum delete/server/utils/rpc_ensure_honda_import_schema.sql via Postgres.
 * Serve SUPABASE_DB_PASSWORD (password Database in Dashboard) + NUXT_PUBLIC_SUPABASE_URL,
 * oppure DATABASE_URL completo.
 *
 *   pnpm run honda:apply-rpc-sql
 */
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadDotEnv() {
  const cwd = process.cwd()
  for (const name of ['.env', '.env.local']) {
    try {
      let txt = readFileSync(resolve(cwd, name), 'utf8')
      if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1)
      for (const line of txt.split(/\r?\n/)) {
        let t = line.trim()
        if (!t || t.startsWith('#')) continue
        if (t.startsWith('export ')) t = t.slice(7).trim()
        const eq = t.indexOf('=')
        if (eq === -1) continue
        const k = t.slice(0, eq).trim()
        let v = t.slice(eq + 1).trim()
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))
          v = v.slice(1, -1)
        const cur = process.env[k]
        if (cur !== undefined && cur !== '') continue
        process.env[k] = v
      }
    } catch {
      /* */
    }
  }
}

function getDatabaseUrl() {
  const direct =
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL ||
    process.env.DIRECT_URL ||
    process.env.POSTGRES_URL ||
    ''
  if (String(direct).trim()) return String(direct).trim()
  const dbPass =
    process.env.SUPABASE_DB_PASSWORD || process.env.POSTGRES_PASSWORD || ''
  const pubUrl = process.env.NUXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || ''
  if (!dbPass || !pubUrl) return ''
  const m = String(pubUrl).trim().match(/^https:\/\/([a-z0-9-]+)\.supabase\.co\/?$/i)
  if (!m) return ''
  const ref = m[1]
  return `postgresql://postgres:${encodeURIComponent(String(dbPass).trim())}@db.${ref}.supabase.co:5432/postgres`
}

loadDotEnv()
const conn = getDatabaseUrl()
if (!conn) {
  console.error(
    'Manca connessione Postgres. Aggiungi al .env:\n' +
      '  SUPABASE_DB_PASSWORD=<password Database da Supabase → Settings → Database>\n' +
      '  (e NUXT_PUBLIC_SUPABASE_URL già presente)\n' +
      'oppure DATABASE_URL=postgresql://postgres:...@db.[ref].supabase.co:5432/postgres'
  )
  process.exit(1)
}

const sqlPath = resolve(__dirname, '../../delete/server/utils/rpc_ensure_honda_import_schema.sql')
const sql = readFileSync(sqlPath, 'utf8')

const { default: pg } = await import('pg')
const client = new pg.Client({
  connectionString: conn,
  ssl: conn.includes('localhost') ? false : { rejectUnauthorized: false },
})
try {
  await client.connect()
  await client.query(sql)
  console.log('OK: RPC ensure_honda_import_schema creata/aggiornata. Ora: pnpm run import:honda-dealers')
} catch (e) {
  console.error('Errore SQL:', e.message || e)
  process.exit(1)
} finally {
  try {
    await client.end()
  } catch {
    /* */
  }
}
