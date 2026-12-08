# Executar na raiz ou pelo caminho completo. Não usa nem cria o banco principal.
param([switch]$RecuperarAdmin)
$ErrorActionPreference = 'Stop'
$env:DB_URL = 'jdbc:postgresql://localhost:5432/marcenwork_test'
if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) {
    $env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Senha EXISTENTE do PostgreSQL (nao altera a senha)' -AsSecureString)).Password
    if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) { throw 'Senha do PostgreSQL nao informada.' }
}
if (Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue) {
    throw 'A porta 8080 está ocupada. Encerre o backend antigo antes de continuar.'
}
Remove-Item Env:MW_TEST_ADMIN_RESET_PASSWORD -ErrorAction SilentlyContinue
if ($RecuperarAdmin) {
    Write-Host 'Modo opcional: redefine apenas admin@marcenwork.local no banco marcenwork_test.'
    $segredo = Read-Host 'Senha desejada para o administrador de teste (pode ser a mesma, mínimo 12 caracteres)' -AsSecureString
    $env:MW_TEST_ADMIN_RESET_PASSWORD = [System.Net.NetworkCredential]::new('', $segredo).Password
    if ($env:MW_TEST_ADMIN_RESET_PASSWORD.Length -lt 12 -or $env:MW_TEST_ADMIN_RESET_PASSWORD.Length -gt 128) {
        Remove-Item Env:MW_TEST_ADMIN_RESET_PASSWORD -ErrorAction SilentlyContinue
        throw 'A senha precisa ter entre 12 e 128 caracteres.'
    }
}
Push-Location (Join-Path $PSScriptRoot 'backend')
try {
    # Argumento explícito prevalece sobre o fallback e sobre DB_URL herdada.
    & mvn.cmd spring-boot:run '-Dspring-boot.run.arguments=--spring.datasource.url=jdbc:postgresql://localhost:5432/marcenwork_test --server.address=127.0.0.1 --server.port=8080'
    if ($LASTEXITCODE -ne 0) { throw "Spring Boot encerrou com código $LASTEXITCODE." }
} finally {
    Remove-Item Env:MW_TEST_ADMIN_RESET_PASSWORD -ErrorAction SilentlyContinue
    Pop-Location
}
