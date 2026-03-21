import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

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
    tipo_concessionario,
    marche_ufficiali,
    numero_civico,
    regione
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
    tipo_concessionario: (tipo_concessionario === 'ufficiale' || tipo_concessionario === 'multimarca' || tipo_concessionario === 'selezionato') ? tipo_concessionario : null,
    marche_ufficiali: Array.isArray(marche_ufficiali) ? marche_ufficiali : [],
    numero_civico: numero_civico ? String(numero_civico).trim() : null,
    regione: regione ? String(regione).trim() : null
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

  return { ...data, generatedPassword: passwordTrim ? undefined : password }
})
