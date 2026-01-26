import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ''

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

export default defineEventHandler(async (event) => {
  try {
    console.log('🗑️ Inizio eliminazione di tutti gli utenti...')

    // STEP 1: Recupera tutti gli utenti usando admin API
    let allUsers: any[] = []
    let page = 1
    const pageSize = 1000 // Max per pagina
    
    while (true) {
      const { data: usersData, error: listError } = await supabase.auth.admin.listUsers({
        page: page,
        perPage: pageSize
      })
      
      if (listError) {
        throw createError({
          statusCode: 500,
          statusMessage: `Errore nel recupero utenti: ${listError.message}`
        })
      }
      
      if (!usersData?.users || usersData.users.length === 0) {
        break
      }
      
      allUsers = allUsers.concat(usersData.users)
      console.log(`📋 Pagina ${page}: trovati ${usersData.users.length} utenti`)
      
      // Se ci sono meno utenti del pageSize, siamo all'ultima pagina
      if (usersData.users.length < pageSize) {
        break
      }
      
      page++
    }
    
    const totalUsers = allUsers.length
    console.log(`📊 Totale utenti da eliminare: ${totalUsers}`)
    
    if (totalUsers === 0) {
      return {
        success: true,
        message: 'Nessun utente da eliminare',
        total: 0,
        deleted: 0,
        failed: 0,
        errors: []
      }
    }
    
    // STEP 2: Elimina ogni utente
    let deleted = 0
    let failed = 0
    const errors: Array<{ userId: string, email: string, error: string }> = []
    
    for (const user of allUsers) {
      try {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
        
        if (deleteError) {
          failed++
          errors.push({
            userId: user.id,
            email: user.email || 'N/A',
            error: deleteError.message
          })
          console.error(`❌ Errore eliminazione utente ${user.email || user.id}: ${deleteError.message}`)
        } else {
          deleted++
          console.log(`✅ Utente eliminato: ${user.email || user.id}`)
        }
      } catch (err: any) {
        failed++
        errors.push({
          userId: user.id,
          email: user.email || 'N/A',
          error: err.message || 'Errore sconosciuto'
        })
        console.error(`❌ Errore eliminazione utente ${user.email || user.id}: ${err.message}`)
      }
    }
    
    console.log(`✅ Eliminazione completata: ${deleted}/${totalUsers} eliminati, ${failed} falliti`)
    
    return {
      success: true,
      message: `Eliminazione completata: ${deleted} eliminati, ${failed} falliti su ${totalUsers} totali`,
      total: totalUsers,
      deleted: deleted,
      failed: failed,
      errors: errors
    }
    
  } catch (error: any) {
    console.error('Errore eliminazione utenti:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.message || 'Errore nell\'eliminazione degli utenti'
    })
  }
})
