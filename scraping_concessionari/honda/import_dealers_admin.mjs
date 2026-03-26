#!/usr/bin/env node
/**
 * Import dealer Honda via Supabase Admin API (nessuna email inviata: email_confirm: true).
 *
 * Login: email pattern nome.citta@motolead.it (univoca; suffisso codice Honda se collisione).
 * Password: --password (default Judin6lt).
 * concessionari + concessionario_sedi: status active.
 *
 * Uso (dalla root del repo, con service role in .env):
 *   pnpm run import:honda-dealers
 *   node scraping_concessionari/honda/import_dealers_admin.mjs --json scraping_concessionari/honda/output/dealers-first10.json --limit 10
 * Tutti gli Honda (dopo `pnpm run scrape:honda-dealers:all`):
 *   node scraping_concessionari/honda/import_dealers_admin.mjs --json scraping_concessionari/honda/output/dealers-all.json --limit 0
 *
 * Rifare l’import su account già creati (allinea schema / fonti_marca_sito):
 *   node scraping_concessionari/honda/import_dealers_admin.mjs --replace-existing --limit 0
 * Solo cancellazione batch (stesso JSON, stesse email generate):
 *   node scraping_concessionari/honda/import_dealers_admin.mjs --delete-only --limit 0
 * Eliminare TUTTI i concessionari: solo `concessionario_sedi`, `concessionari`,
 *   `concessionario_organizzazioni`, `utenti` e account Auth (niente lead/moto/chat/servizi/cache):
 *   node scraping_concessionari/honda/import_dealers_admin.mjs --purge-all-concessionari --yes
 *   Opzionale: `--dry-run` (lista sola). Se il DB ha FK verso altre tabelle su `concessionari.id`,
 *   la DELETE può fallire finché non togli quei vincoli/righe altrove.
 * Cancellazione singola da JSON (come sopra): sedi → concessionario → organizzazione → utenti → Auth.
 * Per eliminare ANCHE lead/chat/moto/servizi/cache su quel dealer: aggiungi `--purge-full` a delete-only/replace.
 *
 * Richiede nel .env (root repo): SUPABASE_SERVICE_ROLE_KEY (stesso nome di Nuxt / .env.example).
 * Alias accettati: NUXT_SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SERVICE_KEY.
 * URL: SUPABASE_URL o NUXT_PUBLIC_SUPABASE_URL.
 * DDL via **API**: dopo aver eseguito UNA VOLTA la RPC (SQL in archivio `delete/server/utils/rpc_ensure_honda_import_schema.sql`) nel SQL Editor,
 *   lo script chiama `supabase.rpc('ensure_honda_import_schema')` (solo service role + URL).
 *   Fallback opzionale: Postgres diretto (DATABASE_URL / SUPABASE_DB_PASSWORD). Senza DDL, insert con fallback colonne.
 * Schema org/sedi: vedi delete/server/utils/concessionario_org_sede.sql in archivio se manca.
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const DEFAULT_SUPABASE_URL = 'https://xffcrstnyfjthlaurlyx.supabase.co'

function loadDotEnv() {
  const cwd = process.cwd()
  const candidates = [resolve(cwd, '.env'), resolve(cwd, '.env.local')]
  for (const p of candidates) {
    try {
      let txt = readFileSync(p, 'utf8')
      if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1)
      for (const line of txt.split(/\r?\n/)) {
        let t = line.trim()
        if (!t || t.startsWith('#')) continue
        if (t.startsWith('export ')) t = t.slice(7).trim()
        const eq = t.indexOf('=')
        if (eq === -1) continue
        const k = t.slice(0, eq).trim()
        let v = t.slice(eq + 1).trim()
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1)
        }
        if (!k) continue
        // Come dotenv: il file non sovrascrive variabili già impostate e non vuote nell’ambiente.
        const cur = process.env[k]
        if (cur !== undefined && cur !== '') continue
        process.env[k] = v
      }
    } catch {
      /* file assente */
    }
  }
}

function getServiceRoleKey() {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    ''
  ).trim()
}

function isMissingOptionalColumnError(msg) {
  return /schema cache|Could not find the .*column|PGRST204/i.test(msg || '')
}

/**
 * URI Postgres diretto (porta 5432). Non è l’URL https del progetto né la service role JWT.
 * Opzioni: DATABASE_URL completa, oppure password DB + URL progetto (stessi del .env Nuxt).
 */
function getDatabaseUrl() {
  const direct =
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL ||
    process.env.DIRECT_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ''
  if (String(direct).trim()) return String(direct).trim()

  const dbPass =
    process.env.SUPABASE_DB_PASSWORD ||
    process.env.POSTGRES_PASSWORD ||
    process.env.PGPASSWORD ||
    ''
  const pubUrl =
    process.env.NUXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || ''
  if (!dbPass || !pubUrl) return ''

  const m = String(pubUrl).trim().match(/^https:\/\/([a-z0-9-]+)\.supabase\.co\/?$/i)
  if (!m) return ''
  const ref = m[1]
  const enc = encodeURIComponent(String(dbPass).trim())
  return `postgresql://postgres:${enc}@db.${ref}.supabase.co:5432/postgres`
}

/** DDL minimo per l’import Honda (IF NOT EXISTS). Richiede tabelle già create (vedi archivio delete/server/utils/concessionario_org_sede.sql). */
const HONDA_IMPORT_DDL = [
  'ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT \'[]\'::jsonb',
  'ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_ufficiali JSONB DEFAULT \'[]\'::jsonb',
  'ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS marche_selezionate JSONB DEFAULT \'[]\'::jsonb',
  'ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS ruoli_per_marca JSONB DEFAULT \'{}\'::jsonb',
  'ALTER TABLE public.concessionari ADD COLUMN IF NOT EXISTS fonti_marca_sito JSONB DEFAULT \'{}\'::jsonb',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_via TEXT',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_numero_civico TEXT',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_cap TEXT',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_citta TEXT',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_provincia TEXT',
  'ALTER TABLE public.concessionario_organizzazioni ADD COLUMN IF NOT EXISTS fatt_regione TEXT',
  'ALTER TABLE public.concessionario_sedi ADD COLUMN IF NOT EXISTS marche_config JSONB NOT NULL DEFAULT \'[]\'::jsonb',
]

/** Prima scelta: solo service role + REST (PostgREST RPC), nessun URI Postgres. */
async function ensureHondaImportSchemaRpc(supabase) {
  const { error } = await supabase.rpc('ensure_honda_import_schema')
  if (!error) {
    console.log('[import-honda] Schema aggiornato via API (RPC ensure_honda_import_schema).')
    return { ok: true, via: 'rpc' }
  }
  const msg = error.message || String(error)
  const missing =
    /does not exist|Could not find the function|schema cache.*function|PGRST202|404/i.test(msg)
  if (missing) {
    console.warn(
      '[import-honda] RPC assente: esegui UNA VOLTA nel SQL Editor Supabase il file:\n' +
        '  delete/server/utils/rpc_ensure_honda_import_schema.sql\n' +
        '  Poi rilancia l’import (solo SUPABASE_SERVICE_ROLE_KEY + URL, niente DATABASE_URL).'
    )
    return { ok: false, via: 'rpc', missing: true }
  }
  console.warn('[import-honda] RPC ensure_honda_import_schema:', msg)
  return { ok: false, via: 'rpc', missing: false }
}

async function ensureHondaImportSchema(supabase) {
  const rpcRes = await ensureHondaImportSchemaRpc(supabase)
  if (rpcRes.ok) return
  await ensureHondaImportSchemaPostgres()
}

/**
 * Fallback: DDL via Postgres diretto (non PostgREST). Dashboard → Database → URI porta 5432.
 */
async function ensureHondaImportSchemaPostgres() {
  const conn = getDatabaseUrl()
  if (!conn) {
    console.warn(
      '[import-honda] Nessun accesso Postgres diretto: salto DDL automatico.\n' +
        '  Aggiungi al .env una di: DATABASE_URL=postgresql://postgres:PASSWORD@db.[ref].supabase.co:5432/postgres\n' +
        '  oppure SUPABASE_DB_PASSWORD=... (password Database in Supabase Dashboard, NON la service role) insieme a NUXT_PUBLIC_SUPABASE_URL.\n' +
        '  In alternativa esegui delete/server/utils/concessionario_org_sede.sql nel SQL Editor.'
    )
    return { ok: false, skipped: true }
  }
  const { default: pg } = await import('pg')
  const client = new pg.Client({
    connectionString: conn,
    ssl: conn.includes('localhost') ? false : { rejectUnauthorized: false },
  })
  try {
    await client.connect()
    for (const sql of HONDA_IMPORT_DDL) {
      await client.query(sql)
    }
    console.log('[import-honda] Schema/colonne per import verificati o creati (Postgres diretto).')
    return { ok: true, skipped: false }
  } catch (e) {
    console.warn('[import-honda] DDL Postgres fallito:', e.message || e)
    console.warn(
      '[import-honda] Esegui manualmente delete/server/utils/concessionario_org_sede.sql (e add_email/url Honda se serve).'
    )
    return { ok: false, skipped: false, error: e }
  } finally {
    try {
      await client.end()
    } catch {
      /* ignore */
    }
  }
}

async function insertConcessionarioRow(supabase, concRow) {
  const { error } = await supabase.from('concessionari').insert(concRow)
  return { error }
}

async function insertOrganizzazioneRow(supabase, orgPayload) {
  let { data, error } = await supabase
    .from('concessionario_organizzazioni')
    .insert(orgPayload)
    .select('id')
    .single()
  if (!error) return { data, error: null, warned: false }
  if (!isMissingOptionalColumnError(error.message)) return { data: null, error, warned: false }
  const min = {
    user_id: orgPayload.user_id,
    nome: orgPayload.nome,
    email: orgPayload.email,
    ragione_sociale: orgPayload.ragione_sociale,
    partita_iva: orgPayload.partita_iva,
    codice_rea: orgPayload.codice_rea,
    codice_sdi: orgPayload.codice_sdi,
  }
  ;({ data, error } = await supabase
    .from('concessionario_organizzazioni')
    .insert(min)
    .select('id')
    .single())
  if (error) return { data: null, error, warned: false }
  return {
    data,
    error: null,
    warned: true,
    message:
      'Colonne fatt_* assenti su concessionario_organizzazioni: insert senza fatturazione. Esegui delete/server/utils/concessionario_org_sede.sql o usa DATABASE_URL per DDL automatico.',
  }
}

async function insertSedeRow(supabase, sedePayload) {
  let { error } = await supabase.from('concessionario_sedi').insert(sedePayload)
  if (!error) return { error: null, warned: false }
  if (!isMissingOptionalColumnError(error.message)) return { error, warned: false }
  const { marche_config: _mc, ...rest } = sedePayload
  ;({ error } = await supabase.from('concessionario_sedi').insert(rest))
  if (error) return { error, warned: false }
  return {
    error: null,
    warned: true,
    message:
      'Colonna marche_config assente su concessionario_sedi: insert senza marche_config. Esegui delete/server/utils/concessionario_org_sede.sql o DATABASE_URL.',
  }
}

function isMissingTableError(msg) {
  return /relation|does not exist|Could not find the table|schema cache/i.test(msg || '')
}

/**
 * Purge “globale” (lead, appuntamenti, chat, moto, servizi, cache Google).
 * Non usata in produzione finché le tabelle sono vuote: attiva solo con flag `--purge-full`.
 * concRowId = concessionari.id; authUserId = concessionari.user_id o id (import Honda).
 */
async function purgeDealerRelatedRowsFull(supabase, concRowId, authUserId) {
  const ids = [...new Set([concRowId, authUserId].filter(Boolean))]
  if (ids.length === 0) return

  const must = (label, { error }) => {
    if (error) throw new Error(`[purge ${label}] ${error.message}`)
  }

  const { data: convRows, error: eConvSel } = await supabase
    .from('conversazioni')
    .select('id')
    .in('concessionario_id', ids)
  must('conversazioni select', { error: eConvSel })
  const convIds = (convRows || []).map((r) => r.id).filter(Boolean)

  const { data: l1, error: eL1 } = await supabase.from('lead').select('id').in('concessionario_id', ids)
  must('lead select', { error: eL1 })
  const leadIdSet = new Set((l1 || []).map((r) => r.id).filter(Boolean))
  if (convIds.length) {
    const { data: l2, error: eL2 } = await supabase.from('lead').select('id').in('conversazione_id', convIds)
    must('lead select conv', { error: eL2 })
    for (const r of l2 || []) leadIdSet.add(r.id)
  }
  const leadIdArr = [...leadIdSet]

  must('appuntamenti', await supabase.from('appuntamenti').delete().in('concessionario_id', ids))
  if (convIds.length) {
    must(
      'appuntamenti by conversazione',
      await supabase.from('appuntamenti').delete().in('conversazione_id', convIds)
    )
  }
  if (leadIdArr.length) {
    must('appuntamenti by lead', await supabase.from('appuntamenti').delete().in('lead_id', leadIdArr))
  }

  if (leadIdArr.length) {
    must('lead by id', await supabase.from('lead').delete().in('id', leadIdArr))
  }
  must('lead by concessionario', await supabase.from('lead').delete().in('concessionario_id', ids))

  if (convIds.length) {
    must('messaggi', await supabase.from('messaggi').delete().in('conversazione_id', convIds))
  }
  must('conversazioni', await supabase.from('conversazioni').delete().in('concessionario_id', ids))

  must(
    'servizi_concessionari',
    await supabase.from('servizi_concessionari').delete().in('concessionario_id', ids)
  )

  must('moto_usate', await supabase.from('moto_usate').delete().in('venditore_id', ids))

  const { data: links, error: eMcSel } = await supabase
    .from('moto_concessionari')
    .select('moto_id')
    .in('concessionario_id', ids)
  must('moto_concessionari select', { error: eMcSel })
  const motoIds = [...new Set((links || []).map((r) => r.moto_id).filter(Boolean))]
  must('moto_concessionari', await supabase.from('moto_concessionari').delete().in('concessionario_id', ids))
  for (const mid of motoIds) {
    const { data: rest, error: eRest } = await supabase
      .from('moto_concessionari')
      .select('id')
      .eq('moto_id', mid)
      .limit(1)
    must('moto_concessionari residual', { error: eRest })
    if (!rest?.length) {
      must('moto orfana', await supabase.from('moto').delete().eq('id', mid))
    }
  }

  for (const tbl of ['google_places_cache', 'google_places_cache_legacy']) {
    const { error } = await supabase.from(tbl).delete().in('concessionario_id', ids)
    if (error && !isMissingTableError(error.message)) {
      throw new Error(`[purge ${tbl}] ${error.message}`)
    }
  }
}

/**
 * Solo sedi + concessionari + organizzazioni + utenti + Auth.
 * Nessuna tabella lead/moto/conversazioni/servizi/cache.
 */
async function deleteConcessionarioTablesAndAuth(supabase, conc) {
  const userId = conc.id
  const orgId = conc.organizzazione_id ?? null
  const authUid = conc.user_id || conc.id

  if (orgId) {
    await supabase.from('concessionario_sedi').delete().eq('organizzazione_id', orgId)
  }
  await supabase.from('concessionario_sedi').delete().eq('legacy_concessionario_id', userId)

  const { error: eConc } = await supabase.from('concessionari').delete().eq('id', userId)
  if (eConc) {
    return {
      ok: false,
      error: eConc,
      userId,
      stage: 'concessionari',
      email: conc.email,
    }
  }

  await supabase.from('concessionario_organizzazioni').delete().eq('user_id', userId)
  if (orgId) {
    await supabase.from('concessionario_organizzazioni').delete().eq('id', orgId)
  }

  const utentePk = authUid || userId
  await supabase.from('utenti').delete().eq('id', utentePk)
  const { error: authErr } = await supabase.auth.admin.deleteUser(utentePk)
  if (authErr && !/not found|User not found|No user found/i.test(authErr.message || '')) {
    return { ok: false, error: authErr, userId, stage: 'auth', email: conc.email }
  }
  return { ok: true, userId, removed: 'db+auth', email: conc.email }
}

async function runPurgeAllConcessionariMinimal(supabase, dryRun) {
  const { data: rows, error } = await supabase
    .from('concessionari')
    .select('id, organizzazione_id, user_id, email')
  if (error) throw error
  const list = rows || []
  console.log(
    `[import-honda] --purge-all-concessionari: ${list.length} righe in concessionari ` +
      '(solo sedi + concessionari + organizzazioni + utenti + Auth).'
  )
  if (dryRun) {
    for (const r of list) {
      console.log(`  [dry-run] ${r.email || r.id}`)
    }
    return { removed: 0, failed: 0, total: list.length }
  }
  let removed = 0
  let failed = 0
  for (const r of list) {
    const res = await deleteConcessionarioTablesAndAuth(supabase, r)
    if (res.ok) {
      console.log(`  OK ${res.email || res.userId}`)
      removed += 1
    } else {
      console.warn(`  ERRORE ${r.email || r.id}:`, res.error?.message || res.reason || res)
      failed += 1
    }
  }
  return { removed, failed, total: list.length }
}

/**
 * Elimina sedi → concessionario → organizzazione → utenti → Auth.
 * Opzionale `purgeFull`: prima chiama purgeDealerRelatedRowsFull (vedi --purge-full).
 */
async function deleteDealerCascade(supabase, loginEmail, options = {}) {
  const purgeFull = options.purgeFull === true
  const emailNorm = String(loginEmail || '').trim().toLowerCase()
  if (!emailNorm || !emailNorm.includes('@')) {
    return { ok: false, reason: 'email non valida' }
  }

  let concFound = null

  const { data: conc } = await supabase
    .from('concessionari')
    .select('id, organizzazione_id, user_id, email')
    .eq('email', loginEmail)
    .maybeSingle()

  if (conc) {
    concFound = conc
  } else {
    const { data: conc2 } = await supabase
      .from('concessionari')
      .select('id, organizzazione_id, user_id, email')
      .ilike('email', emailNorm)
      .maybeSingle()
    if (conc2) concFound = conc2
  }

  if (concFound) {
    const userId = concFound.id
    const authUid = concFound.user_id || concFound.id
    if (purgeFull) {
      try {
        await purgeDealerRelatedRowsFull(supabase, userId, authUid || userId)
      } catch (e) {
        return { ok: false, error: e, userId, stage: 'purge', message: e.message }
      }
    }
    const core = await deleteConcessionarioTablesAndAuth(supabase, concFound)
    if (!core.ok) return core
    return { ok: true, userId: core.userId, removed: purgeFull ? 'db+auth+purge' : 'db+auth' }
  }

  let page = 1
  const perPage = 200
  while (page <= 500) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
    if (error) return { ok: false, error, stage: 'listUsers' }
    const users = data?.users || []
    const u = users.find((x) => (x.email || '').toLowerCase() === emailNorm)
    if (u) {
      if (purgeFull) {
        try {
          await purgeDealerRelatedRowsFull(supabase, u.id, u.id)
        } catch (e) {
          return { ok: false, error: e, userId: u.id, stage: 'purge-orphan', message: e.message }
        }
      }
      await supabase.from('utenti').delete().eq('id', u.id)
      const { error: delErr } = await supabase.auth.admin.deleteUser(u.id)
      if (delErr && !/not found|User not found/i.test(delErr.message || '')) {
        return { ok: false, error: delErr, stage: 'auth-orphan' }
      }
      return { ok: true, userId: u.id, removed: purgeFull ? 'orphan+auth+purge' : 'orphan+auth' }
    }
    if (users.length < perPage) break
    page += 1
  }
  return { ok: true, skipped: true, reason: 'nessun record per questa email' }
}

async function runDeleteBatch(supabase, dealers, label, purgeFull) {
  const usedDel = new Set()
  let removed = 0
  let skipped = 0
  let failed = 0
  console.log(`[import-honda] ${label}${purgeFull ? ' (--purge-full: anche lead/chat/moto/servizi/cache)' : ''}`)
  for (const d of dealers) {
    const ml = d.motolead || {}
    const loginEmail = resolveLoginEmail(ml, d, usedDel)
    const r = await deleteDealerCascade(supabase, loginEmail, { purgeFull })
    if (r.skipped) {
      console.log(`  (nessuno) ${loginEmail}`)
      skipped += 1
    } else if (r.ok) {
      console.log(`  Rimosso ${loginEmail} (${r.removed || 'ok'})`)
      removed += 1
    } else {
      console.warn(`  ERRORE ${loginEmail}:`, r.error?.message || r.reason || r)
      failed += 1
    }
  }
  return { removed, skipped, failed }
}

function normProv(sigla) {
  if (sigla == null || sigla === '') return ''
  const s = String(sigla).trim().toUpperCase()
  if (s.length === 2) return s
  return s.length > 2 ? s.slice(0, 2) : s
}

/** Chiave in fonti_marca_sito / marche_config (es. Honda, Yamaha). */
function marcaChiaveFonti(dealer, ml) {
  const m = String(dealer.marca || ml.marca || '').trim()
  const k = m.slice(0, 80)
  return k || 'Marca'
}

function mergeFontiMarcaSito(dealer, ml, marcaK, urlScheda, mailSito) {
  const fonti = {}
  const raw = ml.fonti_marca_sito || dealer.fonti_marca_sito
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, v] of Object.entries(raw)) {
      if (key && v && typeof v === 'object') fonti[String(key).slice(0, 80)] = v
    }
  }
  fonti[marcaK] = {
    url_scheda: urlScheda || '',
    email_sito: mailSito || null,
  }
  return fonti
}

function buildMarcheAndTipo(dealer, ml, marca) {
  const fad = dealer.fad_vendita_assistenza || ml.fad_vendita_assistenza || {}
  const tipoMl = String(ml.tipo_concessionario || dealer.tipo_concessionario_motolead || 'selezionato').trim()

  const haV = fad.ha_sezione_vendita !== false
  const haA = fad.ha_sezione_assistenza !== false

  let qv
  if (tipoMl === 'ufficiale') qv = 'ufficiale'
  else if (tipoMl === 'officina_autorizzata') qv = null
  else qv = 'rivenditore_selezionato'

  const vendita = Boolean(haV && qv != null)
  const assistenza = Boolean(haA)

  let row
  let uff = []
  let sel = []
  let tipoDb

  if (tipoMl === 'officina_autorizzata' || (!vendita && assistenza)) {
    row = {
      marca,
      qualifica: 'officina_autorizzata',
      qualifica_assistenza: 'officina_autorizzata',
      vendita: false,
      assistenza: true,
    }
    tipoDb = 'selezionato'
  } else if (vendita && assistenza) {
    row = {
      marca,
      qualifica: qv,
      qualifica_vendita: qv,
      qualifica_assistenza: 'officina_autorizzata',
      vendita: true,
      assistenza: true,
    }
    uff = qv === 'ufficiale' ? [marca] : []
    sel = qv === 'rivenditore_selezionato' ? [marca] : []
    tipoDb = qv === 'ufficiale' ? 'ufficiale' : 'selezionato'
  } else if (vendita) {
    row = {
      marca,
      qualifica: qv,
      qualifica_vendita: qv,
      vendita: true,
      assistenza: false,
    }
    uff = qv === 'ufficiale' ? [marca] : []
    sel = qv === 'rivenditore_selezionato' ? [marca] : []
    tipoDb = qv === 'ufficiale' ? 'ufficiale' : 'selezionato'
  } else {
    row = {
      marca,
      qualifica: 'officina_autorizzata',
      qualifica_assistenza: 'officina_autorizzata',
      vendita: false,
      assistenza: true,
    }
    tipoDb = 'selezionato'
  }

  const offV = Boolean(row.vendita)
  const offA = Boolean(row.assistenza)
  return { marcheCfg: [row], uff, sel, tipoDb, offV, offA }
}

function hondaCodeFromSchedaUrl(u) {
  const m = String(u || '').match(/\/(S\d+)\.html/i)
  return m ? m[1].toLowerCase() : ''
}

/** Da "06 9120949" → "06" se manca prefisso_telefono nel JSON minimale. */
function inferPrefissoFromDisplay(disp) {
  const s = String(disp || '').trim()
  if (!s) return ''
  const first = s.split(/\s+/)[0]
  const d = first.replace(/\D/g, '')
  if (d.length >= 2 && d.length <= 6) return d
  return ''
}

function slugify(s) {
  const base = String(s || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  return base || 'x'
}

function motoleadEmail(ml, dealer, used) {
  const nome = (ml.nome || dealer.nome_breve || 'dealer').trim()
  const citta = (ml.comune || ml.citta || '').trim()
  const codRaw = String(
    ml.codice_honda ||
      dealer.codice_honda ||
      hondaCodeFromSchedaUrl(dealer.url || ml.url_scheda_honda) ||
      'x'
  ).toLowerCase()
  const cod = codRaw.replace(/^s/, '') || 'x'

  let baseNome = slugify(nome).slice(0, 22)
  if (baseNome.length < 2) baseNome = `dealer${cod}`
  let baseCity = slugify(citta).slice(0, 18)
  if (baseCity.length < 2) baseCity = 'ita'

  let email = `${baseNome}.${baseCity}@motolead.it`
  if (used.has(email)) email = `${baseNome}.${baseCity}.${cod}@motolead.it`
  let i = 2
  while (used.has(email)) {
    email = `${baseNome}.${baseCity}.${cod}${i}@motolead.it`
    i += 1
  }
  used.add(email)
  return email
}

/** Se `motolead.login_email` (o `email_login`) è valorizzata, usa quella invece del pattern slug. */
function resolveLoginEmail(ml, dealer, used) {
  const raw = String(ml.login_email || ml.email_login || dealer.login_email || '')
    .trim()
    .toLowerCase()
  if (raw) {
    if (!raw.includes('@')) {
      throw new Error(`login_email non valida: ${raw}`)
    }
    if (used.has(raw)) {
      throw new Error(`login_email duplicata nel batch: ${raw}`)
    }
    used.add(raw)
    return raw
  }
  return motoleadEmail(ml, dealer, used)
}

function parseArgs() {
  const out = {
    jsonPath: resolve(process.cwd(), 'scraping_concessionari/honda/output/dealers-first10.json'),
    limit: 10,
    password: process.env.HONDA_IMPORT_PASSWORD || 'Judin6lt',
    dryRun: false,
    replaceExisting: false,
    deleteOnly: false,
    purgeFull: false,
    purgeAllConcessionari: false,
    confirmYes: false,
  }
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--purge-all-concessionari') {
      out.purgeAllConcessionari = true
    } else if (a === '--yes') {
      out.confirmYes = true
    } else if (a === '--json' && argv[i + 1]) {
      out.jsonPath = resolve(process.cwd(), argv[++i])
    } else if (a === '--limit' && argv[i + 1]) {
      out.limit = Math.max(0, parseInt(argv[++i], 10) || 0)
    } else if (a === '--password' && argv[i + 1]) {
      out.password = argv[++i]
    } else if (a === '--dry-run') {
      out.dryRun = true
    } else if (a === '--replace-existing') {
      out.replaceExisting = true
    } else if (a === '--delete-only') {
      out.deleteOnly = true
    } else if (a === '--purge-full') {
      out.purgeFull = true
    }
  }
  return out
}

async function main() {
  loadDotEnv()
  const {
    jsonPath,
    limit,
    password,
    dryRun,
    replaceExisting,
    deleteOnly,
    purgeFull,
    purgeAllConcessionari,
    confirmYes,
  } = parseArgs()

  if (deleteOnly && dryRun) {
    console.error('[import-honda] --delete-only non è compatibile con --dry-run.')
    process.exit(1)
  }

  const url =
    process.env.SUPABASE_URL ||
    process.env.NUXT_PUBLIC_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  const serviceKey = getServiceRoleKey()

  if (purgeAllConcessionari) {
    if (!confirmYes) {
      console.error(
        '[import-honda] --purge-all-concessionari richiede --yes (solo 3 tabelle concessionario + utenti + Auth, niente lead/moto/…).'
      )
      process.exit(1)
    }
    if (!serviceKey) {
      console.error(
        'Manca SUPABASE_SERVICE_ROLE_KEY nel .env (serve per elencare ed eliminare). Esegui dalla root del progetto.'
      )
      process.exit(1)
    }
    const supabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    if (!dryRun) {
      await ensureHondaImportSchema(supabase)
    }
    const stats = await runPurgeAllConcessionariMinimal(supabase, dryRun)
    if (dryRun) {
      console.log('[import-honda] --dry-run: nessuna DELETE eseguita.')
    } else {
      console.log(
        `[import-honda] Fine purge-all: rimossi=${stats.removed} errori=${stats.failed} su ${stats.total}`
      )
    }
    return
  }

  const raw = JSON.parse(readFileSync(jsonPath, 'utf8'))
  let dealers = raw.dealers || []
  if (limit > 0) dealers = dealers.slice(0, limit)

  if (dealers.length === 0) {
    console.error('Nessun dealer nel JSON.')
    process.exit(1)
  }

  if (!dryRun && !serviceKey) {
    console.error(
      'Manca la service role key. Nel .env alla root del repo usa esattamente:\n' +
        '  SUPABASE_SERVICE_ROLE_KEY=eyJ...\n' +
        `(cwd attuale: ${process.cwd()} — cercati .env e .env.local)\n` +
        'Esegui il comando dalla root: pnpm run import:honda-dealers'
    )
    process.exit(1)
  }

  const supabase = dryRun
    ? null
    : createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })

  if (!dryRun && supabase) {
    await ensureHondaImportSchema(supabase)
  }

  if (!dryRun && supabase && (replaceExisting || deleteOnly)) {
    const delStats = await runDeleteBatch(
      supabase,
      dealers,
      deleteOnly
        ? 'Solo eliminazione (--delete-only), stesso ordine email dell’import.'
        : 'Eliminazione prima del re-import (--replace-existing).',
      purgeFull
    )
    console.log(
      `[import-honda] Delete batch: rimossi=${delStats.removed} assenti=${delStats.skipped} errori=${delStats.failed}`
    )
  }

  if (deleteOnly) {
    console.log('[import-honda] --delete-only: nessun import eseguito.')
    return
  }

  const usedEmails = new Set()
  let ok = 0
  let skip = 0
  let fail = 0
  let warnedOrgFatt = false
  let warnedSedeMc = false

  for (const d of dealers) {
    const ml = d.motolead || {}
    const nome = (ml.nome || 'Dealer').trim().slice(0, 500)
    const rs = (ml.ragione_sociale_scheda || nome).trim().slice(0, 500)
    const marcaK = marcaChiaveFonti(d, ml)
    const urlSchedaStr = String(
      d.url || ml.url_scheda_marca || ml.url_scheda_honda || ml.url_scheda || ''
    ).trim()
    const mailSito = (ml.mail_siti_ufficiali || '').trim() || null
    const fonti = mergeFontiMarcaSito(d, ml, marcaK, urlSchedaStr, mailSito)

    const loginEmail = resolveLoginEmail(ml, d, usedEmails)

    const { marcheCfg, uff, sel, tipoDb, offV, offA } = buildMarcheAndTipo(d, ml, marcaK)

    const cap = String(ml.cap || '').trim() || ''
    const via = (ml.via || '').trim()
    const civ = (ml.numero_civico || '').trim() || ''
    const citta = (ml.comune || ml.citta || '').trim()
    // Honda a volte non espone addressRegion a 2 lettere: il DB ha provincia NOT NULL.
    const prov = normProv(ml.provincia) || 'NA'
    const reg = (ml.regione || '').trim()
    const prefStored = String(ml.prefisso_telefono || '').trim()
    const telBody = String(ml.telefono || '').trim()
    let telDisp = String(ml.telefono_display || '').trim()
    if (!telDisp && prefStored && telBody) telDisp = `${prefStored} ${telBody}`.trim()
    else if (!telDisp && telBody) telDisp = telBody
    else if (!telDisp && prefStored) telDisp = prefStored
    const pref =
      prefStored || inferPrefissoFromDisplay(telDisp) || '010'

    const mailFonte = fonti[marcaK]?.email_sito || '(nessuna)'
    console.log(`\n→ ${nome} | login ${loginEmail} | fonti[${marcaK}].email_sito ${mailFonte}`)

    if (dryRun) {
      ok += 1
      continue
    }

    let userId = null
    try {
      const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
        email: loginEmail,
        password,
        email_confirm: true,
      })

      if (authErr) {
        const msg = authErr.message || ''
        if (/already|registered|exists/i.test(msg)) {
          if (replaceExisting) {
            console.warn(`  Account esistente, riprovo dopo cleanup: ${loginEmail}`)
            const dres = await deleteDealerCascade(supabase, loginEmail, { purgeFull })
            if (!dres.ok) {
              console.error('  Cleanup fallito:', dres.error?.message || dres.reason || dres)
              throw authErr
            }
            const retry = await supabase.auth.admin.createUser({
              email: loginEmail,
              password,
              email_confirm: true,
            })
            if (retry.error) throw retry.error
            userId = retry.data.user?.id
            if (!userId) throw new Error('Auth retry: nessun user id')
          } else {
            console.warn(`  Salto: account già esistente (${loginEmail})`)
            skip += 1
            continue
          }
        } else {
          throw authErr
        }
      } else {
        userId = authData?.user?.id
      }

      if (!userId) throw new Error('Auth: nessun user id')

      const concRow = {
        id: userId,
        user_id: userId,
        nome,
        email: loginEmail,
        telefono: telDisp || null,
        citta: citta || null,
        provincia: prov || null,
        regione: reg || null,
        status: 'active',
        ragione_sociale: rs || null,
        cap: cap || null,
        via: via || null,
        numero_civico: civ || null,
        prefisso_telefono: pref,
        tipo_concessionario: tipoDb,
        marche_ufficiali: uff,
        marche_selezionate: sel,
        marche_config: marcheCfg,
        ruoli_per_marca: {},
        fonti_marca_sito: fonti,
        organizzazione_id: null,
        partita_iva: null,
        codice_rea: null,
        codice_sdi: null,
      }

      const insC = await insertConcessionarioRow(supabase, concRow)
      if (insC.error) {
        await supabase.auth.admin.deleteUser(userId)
        throw insC.error
      }

      const orgInsRes = await insertOrganizzazioneRow(supabase, {
        user_id: userId,
        nome,
        email: loginEmail,
        ragione_sociale: rs || null,
        partita_iva: null,
        codice_rea: null,
        codice_sdi: null,
        fatt_via: via || null,
        fatt_numero_civico: civ || null,
        fatt_cap: cap || null,
        fatt_citta: citta || null,
        fatt_provincia: prov || null,
        fatt_regione: reg || null,
      })

      if (orgInsRes.error) {
        await supabase.from('concessionari').delete().eq('id', userId)
        await supabase.auth.admin.deleteUser(userId)
        throw orgInsRes.error
      }
      if (orgInsRes.warned && orgInsRes.message && !warnedOrgFatt) {
        console.warn(`  ${orgInsRes.message}`)
        warnedOrgFatt = true
      }

      const orgId = orgInsRes.data.id

      const sedeRes = await insertSedeRow(supabase, {
        organizzazione_id: orgId,
        nome,
        legacy_concessionario_id: userId,
        via: via || null,
        cap: cap || null,
        citta: citta || null,
        provincia: prov || null,
        regione: reg || null,
        numero_civico: civ || null,
        telefono: telDisp || null,
        prefisso_telefono: pref,
        tipo_concessionario: tipoDb,
        status: 'active',
        marche_ufficiali: uff,
        marche_selezionate: sel,
        ruoli_per_marca: {},
        fonti_marca_sito: fonti,
        marche_config: marcheCfg,
        offre_vendita: offV,
        offre_assistenza: offA,
        offre_noleggio: false,
        telefono_vendita: null,
        email_vendita: null,
        telefono_assistenza: null,
        email_assistenza: null,
      })

      if (sedeRes.error) {
        await supabase.from('concessionario_organizzazioni').delete().eq('id', orgId)
        await supabase.from('concessionari').delete().eq('id', userId)
        await supabase.auth.admin.deleteUser(userId)
        throw sedeRes.error
      }
      if (sedeRes.warned && sedeRes.message && !warnedSedeMc) {
        console.warn(`  ${sedeRes.message}`)
        warnedSedeMc = true
      }

      const { error: linkErr } = await supabase
        .from('concessionari')
        .update({ organizzazione_id: orgId })
        .eq('id', userId)
      if (linkErr) {
        console.error('  Avviso: organizzazione_id non aggiornato:', linkErr.message)
      }

      const { error: uErr } = await supabase.from('utenti').insert({
        id: userId,
        nome,
        email: loginEmail,
        user_type: 'concessionario',
        created_at: new Date().toISOString(),
      })
      if (uErr && !/duplicate|unique|23505/i.test(uErr.message || '')) {
        console.warn('  Avviso utenti:', uErr.message)
      }

      console.log(`  OK id=${userId}`)
      ok += 1
    } catch (e) {
      console.error('  ERRORE:', e.message || e)
      if (userId) {
        try {
          await supabase.from('concessionario_sedi').delete().eq('legacy_concessionario_id', userId)
          await supabase.from('concessionario_organizzazioni').delete().eq('user_id', userId)
          await supabase.from('concessionari').delete().eq('id', userId)
          await supabase.from('utenti').delete().eq('id', userId)
          await supabase.auth.admin.deleteUser(userId)
        } catch {
          /* best effort */
        }
      }
      fail += 1
    }
  }

  console.log(`\nFatto: ok=${ok} saltati=${skip} errori=${fail} dryRun=${dryRun}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
