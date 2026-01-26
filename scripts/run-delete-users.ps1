# Script per eseguire l'eliminazione di tutti gli utenti
$ErrorActionPreference = "Continue"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Eliminazione di tutti gli utenti da Supabase" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Cambia directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectDir = Split-Path -Parent $scriptDir
Set-Location $projectDir

Write-Host "📁 Directory: $projectDir" -ForegroundColor Gray
Write-Host ""

# Verifica file .env
if (Test-Path ".env") {
    Write-Host "✅ File .env trovato" -ForegroundColor Green
    $envContent = Get-Content .env -Raw
    if ($envContent -match "SUPABASE_SERVICE_ROLE_KEY") {
        Write-Host "✅ SUPABASE_SERVICE_ROLE_KEY presente" -ForegroundColor Green
    } else {
        Write-Host "❌ SUPABASE_SERVICE_ROLE_KEY non trovata nel file .env" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "❌ File .env non trovato" -ForegroundColor Red
    exit 1
}

# Verifica script
if (-not (Test-Path "scripts/delete-all-users.js")) {
    Write-Host "❌ Script scripts/delete-all-users.js non trovato" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🚀 Esecuzione script..." -ForegroundColor Yellow
Write-Host ""

# Esegui lo script Node.js e cattura tutto l'output
$process = Start-Process -FilePath "node" -ArgumentList "scripts/delete-all-users.js" -NoNewWindow -Wait -PassThru -RedirectStandardOutput "output.txt" -RedirectStandardError "error.txt"

# Mostra output
if (Test-Path "output.txt") {
    Get-Content "output.txt" | ForEach-Object { Write-Host $_ }
    Remove-Item "output.txt" -ErrorAction SilentlyContinue
}

if (Test-Path "error.txt") {
    $errors = Get-Content "error.txt"
    if ($errors) {
        Write-Host ""
        Write-Host "Errori:" -ForegroundColor Red
        $errors | ForEach-Object { Write-Host $_ -ForegroundColor Red }
    }
    Remove-Item "error.txt" -ErrorAction SilentlyContinue
}

Write-Host ""
if ($process.ExitCode -eq 0) {
    Write-Host "✅ Script completato con successo" -ForegroundColor Green
} else {
    Write-Host "❌ Script completato con errori (Exit Code: $($process.ExitCode))" -ForegroundColor Red
}

exit $process.ExitCode
