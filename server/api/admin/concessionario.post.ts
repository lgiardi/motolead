import { requireSuperadmin } from '~/server/utils/adminAuth'
import { parseFontiMarcaSitoInput } from '~/server/utils/fontiMarcaSito'
import {
  deriveMarcheListeFromConfig,
  marcheConfigFromLegacyLists,
  parseMarcheConfigInput
} from '~/server/utils/parseMarcheConfig'
import { deriveTipoConcessionarioFromConfig } from '~/utils/deriveTipoConcessionarioFromConfig'
import { parseRuoliPerMarcaInput } from '~/server/utils/ruoliPerMarca'
import { patchLegacySedeOperativita } from '~/server/utils/patchLegacySedeOperativita'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { syncConcessionarioToOrgSede } from '~/server/utils/syncConcessionarioOrgSede'

// Nessuna mail inviata al concessionario (email_confirm: true). La password viene mostrata solo nel form admin.

function generatePassword(length = 14) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const body = await readBody(event)
  const {
    nome,
    email,
    password: passwordFromBody,
    citta,
    provincia,
    via,
    cap,
    status = 'pending',
    ragione_sociale,
    telefono,
    prefisso_telefono,
    marche_config,
    marche_ufficiali,
    marche_selezionate,
    ruoli_per_marca,
    fonti_marca_sito,
    numero_civico,
    regione,
    partita_iva,
    codice_rea,
    codice_sdi,
    offre_vendita,
    offre_assistenza
  } = body || {}
  if (!(nome && email)) {
    throw createError({ statusCode: 400, statusMessage: 'Nome e email obbligatori' })
  }
  const passwordTrim = typeof passwordFromBody === 'string' ? passwordFromBody.trim() : ''
  if (passwordTrim && passwordTrim.length < 6) {
    throw createError({ statusCode: 400, statusMessage: 'La password deve avere almeno 6 caratteri' })
  }
  const supabase = getSupabaseServiceClient()
  const emailTrim = String(email).trim()

  // Crea account auth: usa password fornita o genera una casuale (nessuna mail inviata, email_confirm: true)
  const password = passwordTrim || generatePassword()
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: emailTrim,
    password,
    email_confirm: true
  })
  if (authError) {
    if (authError.message?.includes('already been registered') || authError.message?.includes('already registered')) {
      throw createError({ statusCode: 400, statusMessage: 'Un account con questa email esiste già. Usa "Modifica" per collegare un concessionario esistente o un\'email diversa.' })
    }
    throw createError({ statusCode: 500, statusMessage: `Errore creazione account: ${authError.message}` })
  }
  const userId = authUser.user?.id
  if (!userId) {
    throw createError({ statusCode: 500, statusMessage: 'Account creato ma ID utente non restituito' })
  }

  let cfg = parseMarcheConfigInput(marche_config)
  if (cfg.length === 0) {
    cfg = marcheConfigFromLegacyLists(marche_ufficiali, marche_selezionate)
  }
  const listeDer = deriveMarcheListeFromConfig(cfg)

  const row: Record<string, unknown> = {
    id: userId,
    user_id: userId,
    nome: String(nome).trim(),
    email: emailTrim,
    citta: citta ? String(citta).trim() : null,
    provincia: provincia ? String(provincia).trim() : null,
    via: via ? String(via).trim() : null,
    cap: cap ? String(cap).trim() : null,
    status: status === 'active' ? 'active' : 'pending',
    ragione_sociale: ragione_sociale ? String(ragione_sociale).trim() : null,
    telefono: telefono ? String(telefono).trim() : null,
    prefisso_telefono: prefisso_telefono ? String(prefisso_telefono).trim() : null,
    tipo_concessionario: deriveTipoConcessionarioFromConfig(cfg),
    marche_config: cfg,
    marche_ufficiali: listeDer.marche_ufficiali,
    marche_selezionate: listeDer.marche_selezionate,
    ruoli_per_marca: parseRuoliPerMarcaInput(ruoli_per_marca),
    fonti_marca_sito: parseFontiMarcaSitoInput(fonti_marca_sito),
    numero_civico: numero_civico ? String(numero_civico).trim() : null,
    regione: regione ? String(regione).trim() : null,
    partita_iva: partita_iva ? String(partita_iva).trim() : null,
    codice_rea: codice_rea ? String(codice_rea).trim() : null,
    codice_sdi: codice_sdi ? String(codice_sdi).trim() : null
  }
  const { data, error } = await supabase
    .from('concessionari')
    .insert(row)
    .select()
    .single()
  if (error) {
    await supabase.auth.admin.deleteUser(userId)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const { error: utentiError } = await supabase.from('utenti').insert({
    id: userId,
    nome: String(nome).trim(),
    email: emailTrim,
    user_type: 'concessionario',
    created_at: new Date().toISOString()
  })
  if (utentiError) {
    console.warn('Inserimento utenti per concessionario:', utentiError.message)
  }

  await syncConcessionarioToOrgSede(supabase, data)

  if (typeof offre_vendita === 'boolean' || typeof offre_assistenza === 'boolean') {
    await patchLegacySedeOperativita(supabase, data.id, {
      offre_vendita: typeof offre_vendita === 'boolean' ? offre_vendita : undefined,
      offre_assistenza: typeof offre_assistenza === 'boolean' ? offre_assistenza : undefined
    })
  }

  return { ...data, generatedPassword: passwordTrim ? undefined : password }
})
