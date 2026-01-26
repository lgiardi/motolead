# Script PowerShell per eliminare tutti gli utenti
cd $PSScriptRoot\..

Write-Host "🔧 Caricamento configurazione..." -ForegroundColor Cyan

# Carica variabili d'ambiente dal file .env
if (Test-Path .env) {
    Get-Content .env | ForEach-Object {
        if ($_ -match '^([^=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
    Write-Host "✅ File .env caricato" -ForegroundColor Green
} else {
    Write-Host "⚠️ File .env non trovato" -ForegroundColor Yellow
}

# Imposta URL di default se non presente
if (-not $env:SUPABASE_URL) {
    $env:SUPABASE_URL = "https://xffcrstnyfjthlaurlyx.supabase.co"
}

Write-Host "🔗 URL Supabase: $env:SUPABASE_URL" -ForegroundColor Cyan
Write-Host "🔑 Service Role Key presente: $(if ($env:SUPABASE_SERVICE_ROLE_KEY) { 'Sì' } else { 'No' })" -ForegroundColor Cyan

if (-not $env:SUPABASE_SERVICE_ROLE_KEY) {
    Write-Host "❌ SUPABASE_SERVICE_ROLE_KEY non configurata!" -ForegroundColor Red
    Write-Host "   Verifica che il file .env contenga SUPABASE_SERVICE_ROLE_KEY=..." -ForegroundColor Yellow
    exit 1
}

Write-Host "`n🚀 Esecuzione script Node.js..." -ForegroundColor Cyan
Write-Host ""

# Esegui lo script Node.js e cattura l'output
node scripts/delete-all-users.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n❌ Errore durante l'esecuzione!" -ForegroundColor Red
    exit $LASTEXITCODE
} else {
    Write-Host "`n✅ Script completato!" -ForegroundColor Green
}
