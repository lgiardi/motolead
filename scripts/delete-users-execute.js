const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseKey) {
  console.error('ERRORE: SUPABASE_SERVICE_ROLE_KEY non configurata');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

(async () => {
  const result = { total: 0, deleted: 0, failed: 0, errors: [], start: new Date().toISOString() };
  
  try {
    console.log('Recupero utenti...');
    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
    
    if (error) throw error;
    
    const users = data?.users || [];
    result.total = users.length;
    console.log(`Trovati ${users.length} utenti`);
    
    for (const user of users) {
      try {
        const { error: delError } = await supabase.auth.admin.deleteUser(user.id);
        if (delError) {
          result.failed++;
          result.errors.push({ email: user.email || user.id, error: delError.message });
          console.error(`ERRORE: ${user.email || user.id} - ${delError.message}`);
        } else {
          result.deleted++;
          console.log(`OK: ${user.email || user.id}`);
        }
      } catch (err) {
        result.failed++;
        result.errors.push({ email: user.email || user.id, error: err.message });
        console.error(`ERRORE: ${user.email || user.id} - ${err.message}`);
      }
    }
    
    result.end = new Date().toISOString();
    result.success = result.failed === 0;
    
    fs.writeFileSync('delete-result.json', JSON.stringify(result, null, 2));
    console.log(`\nCOMPLETATO: ${result.deleted} eliminati, ${result.failed} falliti`);
    console.log(`Risultato salvato in delete-result.json`);
    
  } catch (error) {
    result.error = error.message;
    result.end = new Date().toISOString();
    fs.writeFileSync('delete-result.json', JSON.stringify(result, null, 2));
    console.error('ERRORE CRITICO:', error.message);
    process.exit(1);
  }
})();
