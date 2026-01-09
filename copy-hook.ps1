# Script per copiare Git hook su Plesk
# Istruzioni per copiare manualmente il file

$sftpHost = "82.165.134.103"
$sftpUser = "root"
$sftpPass = "YYR6aCoO"
$localFile = "deploy\post-receive"
$remotePath = "/var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/post-receive"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Copia Git Hook su Plesk" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verifica se il file esiste
if (-not (Test-Path $localFile)) {
    Write-Host "ERRORE: File $localFile non trovato!" -ForegroundColor Red
    exit 1
}

Write-Host "File da copiare: $localFile" -ForegroundColor Green
Write-Host "Destinazione: $remotePath" -ForegroundColor Green
Write-Host ""
Write-Host "ISTRUZIONI:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Usa File Manager su Plesk:" -ForegroundColor Cyan
Write-Host "   - Vai su File Manager"
Write-Host "   - Naviga a: httpdocs/.git/hooks/"
Write-Host "   - Crea la directory 'hooks' se non esiste"
Write-Host "   - Carica il file: $localFile"
Write-Host "   - Rinominalo in: post-receive"
Write-Host "   - Rendi eseguibile: chmod +x post-receive"
Write-Host ""
Write-Host "2. Oppure usa WinSCP:" -ForegroundColor Cyan
Write-Host "   - Connettiti a: $sftpHost"
Write-Host "   - User: $sftpUser"
Write-Host "   - Password: $sftpPass"
Write-Host "   - Naviga a: /var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/"
Write-Host "   - Crea la directory 'hooks' se non esiste"
Write-Host "   - Copia il file: $localFile"
Write-Host "   - Rendi eseguibile (proprieta' > Permessi > Eseguibile)"
Write-Host ""
Write-Host "3. Dopo aver copiato, testa con:" -ForegroundColor Cyan
Write-Host "   - Fai un push su GitHub"
Write-Host "   - Il webhook farà il pull"
Write-Host "   - Il hook eseguirà automaticamente lo script di deploy"
Write-Host ""
