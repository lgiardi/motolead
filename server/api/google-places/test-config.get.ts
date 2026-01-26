import { createError } from 'h3'

export default defineEventHandler(async (event) => {
  const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || ''
  
  const config = {
    api_key_configured: !!googleApiKey,
    api_key_length: googleApiKey.length,
    api_key_preview: googleApiKey ? `${googleApiKey.substring(0, 10)}...${googleApiKey.substring(googleApiKey.length - 4)}` : 'NON CONFIGURATA',
    env_variables: {
      SUPABASE_URL: !!process.env.SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_ANON_KEY: !!process.env.SUPABASE_ANON_KEY,
      GOOGLE_PLACES_API_KEY: !!process.env.GOOGLE_PLACES_API_KEY
    }
  }
  
  // Test semplice dell'API se la chiave è configurata
  let api_test = null
  if (googleApiKey) {
    try {
      // Test con una chiamata semplice a Text Search
      const testUrl = 'https://places.googleapis.com/v1/places:searchText'
      const response = await fetch(testUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName'
        },
        body: JSON.stringify({
          textQuery: 'test',
          languageCode: 'it',
          regionCode: 'IT',
          pageSize: 1
        })
      })
      
      if (response.ok) {
        api_test = {
          status: 'success',
          message: 'API Key funziona correttamente ✅',
          status_code: response.status
        }
      } else {
        const errorText = await response.text()
        api_test = {
          status: 'error',
          message: `Errore API: ${response.status}`,
          error: errorText.substring(0, 200),
          status_code: response.status,
          possible_causes: response.status === 403 
            ? ['API Key non valida', 'Places API (New) non abilitata', 'Restrizioni API Key troppo restrittive']
            : response.status === 400
            ? ['Formato richiesta non valido', 'FieldMask non valido']
            : ['Errore sconosciuto - controlla i log']
        }
      }
    } catch (error: any) {
      api_test = {
        status: 'error',
        message: 'Errore nella chiamata API',
        error: error.message
      }
    }
  } else {
    api_test = {
      status: 'not_configured',
      message: 'API Key non configurata - imposta GOOGLE_PLACES_API_KEY nel file .env'
    }
  }
  
  return {
    config,
    api_test,
    instructions: {
      step_1: 'Vai su Google Cloud Console: https://console.cloud.google.com/',
      step_2: 'Abilita "Places API (New)"',
      step_3: 'Crea o verifica la tua API Key',
      step_4: 'Aggiungi GOOGLE_PLACES_API_KEY nel file .env',
      step_5: 'Riavvia il server',
      detailed_guide: 'Vedi GUIDA_ATTIVAZIONE_API_GOOGLE_PLACES.md per istruzioni dettagliate'
    }
  }
})
