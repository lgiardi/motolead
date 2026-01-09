# Script PowerShell per copiare il Git hook su Plesk via SFTP
# Usa WinSCP o PSCP se disponibili

$sftpHost = "82.165.134.103"
$sftpUser = "root"
$sftpPass = "YYR6aCoO"
$localFile = ".git\hooks\post-receive"
$remotePath = "/var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/post-receive"

Write-Host "📋 Configurazione SFTP:"
Write-Host "   Host: $sftpHost"
Write-Host "   User: $sftpUser"
Write-Host "   File locale: $localFile"
Write-Host "   Destinazione: $remotePath"
Write-Host ""

# Verifica se il file locale esiste
if (-not (Test-Path $localFile)) {
    Write-Host "❌ ERRORE: File $localFile non trovato!"
    exit 1
}

Write-Host "✅ File locale trovato"
Write-Host ""
Write-Host "Per copiare il file, usa uno di questi metodi:"
Write-Host ""
Write-Host "METODO 1: Usa WinSCP (se installato):"
Write-Host "   1. Apri WinSCP"
Write-Host "   2. Connettiti a: $sftpHost"
Write-Host "   3. User: $sftpUser, Password: $sftpPass"
Write-Host "   4. Naviga a: /var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/"
Write-Host "   5. Crea la directory 'hooks' se non esiste"
Write-Host "   6. Copia il file post-receive"
Write-Host ""
Write-Host "METODO 2: Usa PSCP (PuTTY):"
Write-Host "   pscp -P 22 $localFile ${sftpUser}@${sftpHost}:$remotePath"
Write-Host ""
Write-Host "METODO 3: Usa SSH diretto (se hai accesso SSH):"
Write-Host "   ssh $sftpUser@$sftpHost 'mkdir -p /var/www/vhosts/prontomoto.it/httpdocs/.git/hooks'"
Write-Host "   scp $localFile ${sftpUser}@${sftpHost}:$remotePath"
Write-Host "   ssh $sftpUser@$sftpHost 'chmod +x $remotePath'"
