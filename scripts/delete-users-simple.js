const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Carica .env
try {
  require('dotenv').config();
} catch (e) {}

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

const resultFile = path.join(__dirname, 'delete-users-result.json');

function log(message) {
  console.log(message);
  const timestamp = new Date().toISOString();
  fs.appendFileSync(resultFile, `[${timestamp}] ${message}\n`);
}

async function deleteAllUsers() {
  const result = {
    startTime: new Date().toISOString(),
    total: 0,
    deleted: 0,
    failed: 0,
    errors: [],
    users: []
  };

  try {
    if (!supabaseKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY non configurata');
    }

    log('Inizio eliminazione utenti...');
    log(`URL: ${supabaseUrl}`);
    log(`Key presente: ${supabaseKey ? 'Sì' : 'No'}`);

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Recupera tutti gli utenti
    let allUsers = [];
    let page = 1;
    
    while (true) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      if (!data?.users || data.users.length === 0) break;
      allUsers = allUsers.concat(data.users);
      log(`Pagina ${page}: ${data.users.length} utenti`);
      if (data.users.length < 1000) break;
      page++;
    }

    result.total = allUsers.length;
    log(`Totale utenti: ${result.total}`);

    if (result.total === 0) {
      log('Nessun utente da eliminare');
      result.endTime = new Date().toISOString();
      result.success = true;
      fs.writeFileSync(resultFile, JSON.stringify(result, null, 2));
      return;
    }

    // Elimina ogni utente
    for (const user of allUsers) {
      try {
        const { error } = await supabase.auth.admin.deleteUser(user.id);
        if (error) {
          result.failed++;
          result.errors.push({ userId: user.id, email: user.email || 'N/A', error: error.message });
          log(`ERRORE: ${user.email || user.id} - ${error.message}`);
        } else {
          result.deleted++;
          result.users.push({ id: user.id, email: user.email || 'N/A', status: 'deleted' });
          log(`OK: ${user.email || user.id}`);
        }
      } catch (err) {
        result.failed++;
        result.errors.push({ userId: user.id, email: user.email || 'N/A', error: err.message });
        log(`ERRORE: ${user.email || user.id} - ${err.message}`);
      }
    }

    result.endTime = new Date().toISOString();
    result.success = result.failed === 0;
    log(`Completato: ${result.deleted} eliminati, ${result.failed} falliti`);

  } catch (error) {
    result.error = error.message;
    result.success = false;
    log(`ERRORE CRITICO: ${error.message}`);
  }

  // Salva risultato
  fs.writeFileSync(resultFile, JSON.stringify(result, null, 2));
  log(`Risultato salvato in: ${resultFile}`);
  
  // Mostra riepilogo
  console.log('\n=== RIEPILOGO ===');
  console.log(`Totale: ${result.total}`);
  console.log(`Eliminati: ${result.deleted}`);
  console.log(`Falliti: ${result.failed}`);
  if (result.errors.length > 0) {
    console.log('\nErrori:');
    result.errors.forEach(e => console.log(`  - ${e.email}: ${e.error}`));
  }
}

// Pulisci file risultato precedente
if (fs.existsSync(resultFile)) {
  fs.unlinkSync(resultFile);
}

deleteAllUsers().catch(err => {
  console.error('Errore fatale:', err);
  process.exit(1);
});
