$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

Write-Host "=== ELIMINAZIONE UTENTI SUPABASE ===" -ForegroundColor Cyan

# Carica .env
$envVars = @{}
if (Test-Path .env) {
    Get-Content .env | ForEach-Object {
        if ($_ -match '^([^=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            $envVars[$key] = $value
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
}

if (-not $envVars['SUPABASE_SERVICE_ROLE_KEY']) {
    Write-Host "ERRORE: SUPABASE_SERVICE_ROLE_KEY non trovata" -ForegroundColor Red
    exit 1
}

Write-Host "Configurazione OK" -ForegroundColor Green
Write-Host "Esecuzione script Node.js..." -ForegroundColor Yellow

# Esegui script e cattura output
$outputFile = "delete-execution-output.txt"
node scripts/delete-users-execute.js *> $outputFile

Start-Sleep -Seconds 8

# Mostra output
if (Test-Path $outputFile) {
    Write-Host "`n=== OUTPUT ===" -ForegroundColor Cyan
    Get-Content $outputFile
    Remove-Item $outputFile -ErrorAction SilentlyContinue
}

# Mostra risultato JSON
if (Test-Path "delete-result.json") {
    Write-Host "`n=== RISULTATO ===" -ForegroundColor Cyan
    $result = Get-Content "delete-result.json" | ConvertFrom-Json
    Write-Host "Totale: $($result.total)" -ForegroundColor White
    Write-Host "Eliminati: $($result.deleted)" -ForegroundColor Green
    Write-Host "Falliti: $($result.failed)" -ForegroundColor $(if ($result.failed -gt 0) { "Red" } else { "Green" })
    if ($result.errors.Count -gt 0) {
        Write-Host "`nErrori:" -ForegroundColor Red
        $result.errors | ForEach-Object { Write-Host "  - $($_.email): $($_.error)" -ForegroundColor Red }
    }
}
