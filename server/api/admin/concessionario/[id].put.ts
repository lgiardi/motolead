import { requireSuperadmin } from '~/server/utils/adminAuth'
import { parseFontiMarcaSitoInput } from '~/server/utils/fontiMarcaSito'
import { deriveMarcheListeFromConfig, parseMarcheConfigInput } from '~/server/utils/parseMarcheConfig'
import { deriveTipoConcessionarioFromConfig } from '~/utils/deriveTipoConcessionarioFromConfig'
import { patchLegacySedeOperativita } from '~/server/utils/patchLegacySedeOperativita'
import { parseRuoliPerMarcaInput } from '~/server/utils/ruoliPerMarca'
import { getSupabaseServiceClient } from '~/server/utils/supabase'
import { syncConcessionarioToOrgSede } from '~/server/utils/syncConcessionarioOrgSede'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'ID richiesto' })
  const body = await readBody(event) || {}
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : ''
  if (newPassword && newPassword.length < 6) {
    throw createError({ statusCode: 400, statusMessage: 'La nuova password deve avere almeno 6 caratteri' })
  }
  const sedeVendita = body.offre_vendita
  const sedeAssistenza = body.offre_assistenza
  const hasSedeOperativita =
    typeof sedeVendita === 'boolean' || typeof sedeAssistenza === 'boolean'

  const allowed = ['nome', 'email', 'citta', 'provincia', 'via', 'cap', 'status', 'ragione_sociale', 'telefono', 'prefisso_telefono', 'tipo_concessionario', 'marche_ufficiali', 'marche_selezionate', 'ruoli_per_marca', 'fonti_marca_sito', 'numero_civico', 'regione', 'partita_iva', 'codice_rea', 'codice_sdi']
  const updates: Record<string, unknown> = {}
  if (body.marche_config !== undefined) {
    const cfg = parseMarcheConfigInput(body.marche_config)
    updates.marche_config = cfg
    Object.assign(updates, deriveMarcheListeFromConfig(cfg))
    updates.tipo_concessionario = deriveTipoConcessionarioFromConfig(cfg)
  }
  for (const key of allowed) {
    if (body[key] === undefined) continue
    if ((key === 'marche_ufficiali' || key === 'marche_selezionate') && body.marche_config !== undefined) continue
    if (key === 'tipo_concessionario' && body.marche_config !== undefined) continue
    if (key === 'status') updates[key] = body[key] === 'active' ? 'active' : 'pending'
    else if (key === 'marche_ufficiali') updates[key] = Array.isArray(body[key]) ? body[key] : []
    else if (key === 'marche_selezionate') updates[key] = Array.isArray(body[key]) ? body[key] : []
    else if (key === 'ruoli_per_marca') updates[key] = parseRuoliPerMarcaInput(body[key])
    else if (key === 'fonti_marca_sito') updates[key] = parseFontiMarcaSitoInput(body[key])
    else if (key === 'tipo_concessionario') updates[key] = (body[key] === 'ufficiale' || body[key] === 'multimarca' || body[key] === 'selezionato') ? body[key] : null
    else updates[key] = body[key] == null ? null : String(body[key]).trim()
  }

  if (Object.keys(updates).length === 0 && !newPassword && !hasSedeOperativita) {
    throw createError({ statusCode: 400, statusMessage: 'Nessun campo da aggiornare' })
  }

  const supabase = getSupabaseServiceClient()
  if (newPassword) {
    const { error: pwdError } = await supabase.auth.admin.updateUserById(id, { password: newPassword })
    if (pwdError) throw createError({ statusCode: 500, statusMessage: `Errore aggiornamento password: ${pwdError.message}` })
  }

  let data: Record<string, unknown> | null = null
  if (Object.keys(updates).length > 0) {
    const { data: updated, error } = await supabase
      .from('concessionari')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw createError({ statusCode: 500, statusMessage: error.message })
    data = updated as Record<string, unknown>
  } else {
    const { data: row, error: fetchError } = await supabase.from('concessionari').select('*').eq('id', id).single()
    if (fetchError) throw createError({ statusCode: 500, statusMessage: fetchError.message })
    data = row as Record<string, unknown>
  }

  await syncConcessionarioToOrgSede(supabase, data as any)

  if (hasSedeOperativita) {
    await patchLegacySedeOperativita(supabase, id, {
      offre_vendita: typeof sedeVendita === 'boolean' ? sedeVendita : undefined,
      offre_assistenza: typeof sedeAssistenza === 'boolean' ? sedeAssistenza : undefined
    })
  }

  return data
})
