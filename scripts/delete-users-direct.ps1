# Script PowerShell per eliminare tutti gli utenti direttamente da Supabase
param(
    [string]$SupabaseUrl = "https://xffcrstnyfjthlaurlyx.supabase.co",
    [string]$ServiceRoleKey = ""
)

Write-Host "🗑️ Eliminazione di tutti gli utenti da Supabase" -ForegroundColor Cyan
Write-Host ""

# Carica Service Role Key dal file .env se non fornita
if (-not $ServiceRoleKey -and (Test-Path ".env")) {
    $envContent = Get-Content .env
    foreach ($line in $envContent) {
        if ($line -match '^SUPABASE_SERVICE_ROLE_KEY=(.+)') {
            $ServiceRoleKey = $matches[1].Trim()
            break
        }
    }
}

if (-not $ServiceRoleKey) {
    Write-Host "❌ SUPABASE_SERVICE_ROLE_KEY non trovata!" -ForegroundColor Red
    Write-Host "   Fornisci la chiave come parametro o nel file .env" -ForegroundColor Yellow
    exit 1
}

Write-Host "🔗 URL: $SupabaseUrl" -ForegroundColor Gray
Write-Host "🔑 Key: $($ServiceRoleKey.Substring(0, [Math]::Min(20, $ServiceRoleKey.Length)))..." -ForegroundColor Gray
Write-Host ""

# Usa il client Supabase tramite Node.js
$scriptContent = @"
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = '$SupabaseUrl';
const supabaseKey = '$ServiceRoleKey';

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

async function deleteAll() {
  try {
    console.log('🗑️ Recupero utenti...');
    let allUsers = [];
    let page = 1;
    
    while (true) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      if (!data?.users || data.users.length === 0) break;
      allUsers = allUsers.concat(data.users);
      console.log(\`📋 Pagina \${page}: \${data.users.length} utenti\`);
      if (data.users.length < 1000) break;
      page++;
    }
    
    console.log(\`📊 Totale: \${allUsers.length} utenti\`);
    if (allUsers.length === 0) {
      console.log('✅ Nessun utente da eliminare');
      return;
    }
    
    let deleted = 0;
    let failed = 0;
    
    for (const user of allUsers) {
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      if (error) {
        failed++;
        console.error(\`❌ \${user.email || user.id}: \${error.message}\`);
      } else {
        deleted++;
        console.log(\`✅ \${user.email || user.id}\`);
      }
    }
    
    console.log(\`\n✅ Completato: \${deleted} eliminati, \${failed} falliti\`);
  } catch (error) {
    console.error('❌ Errore:', error.message);
    process.exit(1);
  }
}

deleteAll();
"@

$tempScript = [System.IO.Path]::GetTempFileName() + ".js"
$scriptContent | Out-File -FilePath $tempScript -Encoding UTF8

try {
    node $tempScript
} finally {
    Remove-Item $tempScript -ErrorAction SilentlyContinue
}
