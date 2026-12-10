param([switch]$ServirFrontend, [int]$PortaFrontend = 5500)

$ErrorActionPreference = 'Stop'
$versao = '7-final-1'
$sha = [System.Security.Cryptography.SHA256]::Create()
try { $instancia = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($PSScriptRoot.ToLowerInvariant() + '|' + $versao))).Replace('-', '').ToLowerInvariant() } finally { $sha.Dispose() }
$apiUrl = 'http://localhost:8080/api/health'
$frontendPort = 5500
$frontendUrl = "http://localhost:$frontendPort/01-login.html"

function Test-PortaTcp([int]$Porta) {
    $cliente = $null
    try {
        $cliente = New-Object System.Net.Sockets.TcpClient
        $conexao = $cliente.BeginConnect('127.0.0.1', $Porta, $null, $null)
        if (-not $conexao.AsyncWaitHandle.WaitOne(1500)) { return $false }
        $cliente.EndConnect($conexao)
        return $true
    } catch {
        return $false
    } finally {
        if ($cliente) { $cliente.Close() }
    }
}

function Test-ApiMarcenWork {
    try {
        $saude = Invoke-RestMethod -Uri $apiUrl -Method Get -TimeoutSec 3
        if ($saude.nomeBanco -ne 'marcenwork_test') {
            throw "A API na porta 8080 confirmou o banco '$($saude.nomeBanco)', nao marcenwork_test. Nenhum servidor foi iniciado."
        }
        if ($saude.versao -ne $versao -or $saude.instancia -ne $instancia) {
            throw 'A API ativa pertence a outra versao ou pasta. Encerre o backend antigo antes de iniciar esta copia.'
        }
        return $true
    } catch {
        if ($_.Exception.Message -like '*confirmou o banco*' -or $_.Exception.Message -like '*outra versao ou pasta*') { throw }
        return $false
    }
}

function Test-FrontendMarcenWork {
    try {
        $pagina = Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 3
        return ($pagina.StatusCode -eq 200 -and $pagina.Headers['X-MarcenWork-Frontend'] -eq $instancia -and $pagina.Content -match 'name="email"')
    } catch {
        return $false
    }
}

function Test-ApiFrontendOrigin([string]$Origin) {
    $headers = @{
        Origin = $Origin
        'Access-Control-Request-Method' = 'POST'
        'Access-Control-Request-Headers' = 'authorization,content-type'
    }
    try {
        $resposta = Invoke-WebRequest -Uri 'http://localhost:8080/api/auth/login' -Method Options -Headers $headers -UseBasicParsing -TimeoutSec 5
        return ($resposta.Headers['Access-Control-Allow-Origin'] -eq $Origin)
    } catch {
        $resposta = $_.Exception.Response
        return ($resposta -and $resposta.Headers['Access-Control-Allow-Origin'] -eq $Origin)
    }
}

function Get-StartupLogs([string]$StdoutPath, [string]$StderrPath, [string]$Component, [string]$Secret) {
    $secoes = @()
    foreach ($registro in @(@{ Caminho = $StdoutPath; Nome = 'stdout' }, @{ Caminho = $StderrPath; Nome = 'stderr' })) {
        if (-not (Test-Path -LiteralPath $registro.Caminho)) { continue }
        try {
            $texto = [System.IO.File]::ReadAllText($registro.Caminho)
            if ($Secret) { $texto = $texto.Replace($Secret, '[SENHA REDIGIDA]') }
            if (-not [string]::IsNullOrWhiteSpace($texto)) {
                $secoes += "$Component $($registro.Nome):`r`n$($texto.TrimEnd())"
            }
        } catch {
            $secoes += "$Component $($registro.Nome): nao foi possivel ler o registro temporario."
        }
    }
    return ($secoes -join "`r`n")
}

function Get-FrontendStartupLogs($StdoutTask, $StderrTask, [switch]$Wait) {
    $secoes = @()
    foreach ($registro in @(@{ Tarefa = $StdoutTask; Nome = 'stdout' }, @{ Tarefa = $StderrTask; Nome = 'stderr' })) {
        if (-not $registro.Tarefa) { continue }
        try {
            if ($Wait) { $registro.Tarefa.Wait() | Out-Null }
            if ($registro.Tarefa.IsCompleted) {
                $texto = $registro.Tarefa.Result
                if (-not [string]::IsNullOrWhiteSpace($texto)) {
                    $secoes += "Frontend $($registro.Nome):`r`n$($texto.TrimEnd())"
                }
            }
        } catch {
            $secoes += "Frontend $($registro.Nome): nao foi possivel ler a saida do processo."
        }
    }
    return ($secoes -join "`r`n")
}

function Start-ServidorFrontend([int]$Porta) {
    $raizFrontend = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'frontend'))
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Porta)
    $tiposConteudo = @{
        '.css' = 'text/css; charset=utf-8'
        '.html' = 'text/html; charset=utf-8'
        '.ico' = 'image/x-icon'
        '.jpeg' = 'image/jpeg'
        '.jpg' = 'image/jpeg'
        '.js' = 'application/javascript; charset=utf-8'
        '.json' = 'application/json; charset=utf-8'
        '.png' = 'image/png'
        '.svg' = 'image/svg+xml'
        '.webp' = 'image/webp'
        '.woff' = 'font/woff'
        '.woff2' = 'font/woff2'
    }

    $listener.Start()
    Write-Host "Servidor local do frontend iniciado em http://localhost:$Porta"
    [Console]::Out.Flush()
    [Console]::Error.Flush()
    [Console]::Out.Close()
    [Console]::Error.Close()
    while ($true) {
        $cliente = $listener.AcceptTcpClient()
        try {
            $cliente.ReceiveTimeout = 5000
            $fluxo = $cliente.GetStream()
            $leitor = New-Object System.IO.StreamReader($fluxo, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $linhaRequisicao = $leitor.ReadLine()
            $linhaCabecalho = $leitor.ReadLine()
            while ($null -ne $linhaCabecalho -and $linhaCabecalho -ne '') {
                $linhaCabecalho = $leitor.ReadLine()
            }

            $metodo = ''
            $caminho = ''
            if ($linhaRequisicao -match '^(\S+)\s+(\S+)\s+HTTP/\d(?:\.\d)?$') {
                $metodo = $Matches[1]
                $caminho = [System.Uri]::UnescapeDataString(($Matches[2] -split '\?', 2)[0])
            }

            $status = '200 OK'
            $conteudo = [byte[]]@()
            $tipo = 'application/octet-stream'
            if ($metodo -notin @('GET', 'HEAD')) {
                $status = '405 Method Not Allowed'
            } elseif (-not $caminho.StartsWith('/')) {
                $status = '400 Bad Request'
            } else {
                if ($caminho -eq '/') { $caminho = '/index.html' }
                $caminhoSistema = [System.IO.Path]::GetFullPath((Join-Path $raizFrontend ($caminho.TrimStart('/') -replace '/', '\')))
                if (-not $caminhoSistema.StartsWith($raizFrontend + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
                    $status = '403 Forbidden'
                } elseif (-not (Test-Path -LiteralPath $caminhoSistema -PathType Leaf)) {
                    $status = '404 Not Found'
                } else {
                    $conteudo = [System.IO.File]::ReadAllBytes($caminhoSistema)
                    $extensao = [System.IO.Path]::GetExtension($caminhoSistema).ToLowerInvariant()
                    if ($tiposConteudo.ContainsKey($extensao)) { $tipo = $tiposConteudo[$extensao] }
                }
            }

            $cabecalho = "HTTP/1.1 $status`r`nContent-Type: $tipo`r`nContent-Length: $($conteudo.Length)`r`nConnection: close`r`nX-Content-Type-Options: nosniff`r`nX-MarcenWork-Frontend: $instancia`r`nCache-Control: no-store`r`n`r`n"
            $bytesCabecalho = [System.Text.Encoding]::ASCII.GetBytes($cabecalho)
            $fluxo.Write($bytesCabecalho, 0, $bytesCabecalho.Length)
            if ($metodo -ne 'HEAD' -and $conteudo.Length -gt 0) { $fluxo.Write($conteudo, 0, $conteudo.Length) }
            $fluxo.Flush()
        } catch [System.IO.IOException] {
            # A browser can cancel in-flight assets when navigating between pages.
        } catch [System.Net.Sockets.SocketException] {
        } finally {
            $cliente.Close()
        }
    }
}

if ($ServirFrontend) {
    Start-ServidorFrontend -Porta $PortaFrontend
    exit 0
}

try {
    $java = Get-Command java.exe -ErrorAction SilentlyContinue
    if (-not $java) { throw 'Java nao encontrado no PATH. Instale o JDK 21 e abra novamente o inicializador.' }
    $versaoJava = (& $env:ComSpec /d /c 'java.exe -version 2>&1' | Out-String)
    $codigoJava = $LASTEXITCODE
    if ($codigoJava -ne 0) { throw "java.exe -version falhou (codigo $codigoJava): $($versaoJava.Trim())" }
    if ($versaoJava -notmatch '(?i)version\s+"?(\d+)') { throw 'Nao foi possivel identificar a versao do Java instalado.' }
    if ([int]$Matches[1] -lt 21) { throw "O backend exige JDK 21 ou superior. Versao encontrada: $($Matches[1])." }
    Write-Host "Java encontrado: versao $($Matches[1])."
    $compiladorJava = Get-Command javac.exe -ErrorAction SilentlyContinue
    if (-not $compiladorJava) { throw 'O compilador javac nao foi encontrado no PATH. Instale um JDK 21 ou superior.' }
    $versaoCompilador = (& $env:ComSpec /d /c 'javac.exe -version 2>&1' | Out-String)
    $codigoCompilador = $LASTEXITCODE
    if ($codigoCompilador -ne 0) { throw "javac.exe -version falhou (codigo $codigoCompilador): $($versaoCompilador.Trim())" }
    if ($versaoCompilador -notmatch '(?i)javac\s+(\d+)' -or [int]$Matches[1] -lt 21) {
        throw "O compilador do JDK 21 ou superior nao esta disponivel. Resultado: $($versaoCompilador.Trim())"
    }

    $maven = Get-Command mvn.cmd -ErrorAction SilentlyContinue
    if (-not $maven) { throw 'Maven nao encontrado no PATH. Instale o Maven e abra novamente o inicializador.' }
    $versaoMaven = (& $env:ComSpec /d /c 'mvn.cmd -version 2>&1' | Out-String)
    $codigoMaven = $LASTEXITCODE
    if ($codigoMaven -ne 0) { throw "mvn.cmd -version falhou (codigo $codigoMaven): $($versaoMaven.Trim())" }
    if ($versaoMaven -notmatch '(?im)^\s*Apache Maven\s+(\d+(?:\.\d+)+)') {
        throw "Nao foi possivel identificar a versao do Maven. Resultado: $($versaoMaven.Trim())"
    }
    $linhaMaven = ($versaoMaven -split "`r?`n" | Select-Object -First 1).Trim()
    Write-Host "Maven encontrado: $linhaMaven"

    if (-not (Test-PortaTcp 5432)) {
        throw 'PostgreSQL nao esta aceitando conexoes em localhost:5432. Inicie o servico PostgreSQL e tente novamente.'
    }
    Write-Host 'PostgreSQL disponivel em localhost:5432.'

    $apiJaIniciada = Test-ApiMarcenWork
    if (-not $apiJaIniciada) {
        if (Test-PortaTcp 8080) {
            throw 'A porta 8080 esta ocupada, mas a API nao confirmou marcenwork_test. Feche ou verifique o processo por conta propria; nenhum processo foi encerrado.'
        }

        $usuarioBanco = Read-Host 'Usuario PostgreSQL [postgres]'
        if ([string]::IsNullOrWhiteSpace($usuarioBanco)) { $usuarioBanco = 'postgres' }
        $senhaSegura = Read-Host 'Senha do usuario PostgreSQL (nao sera salva em arquivo)' -AsSecureString
        if ($senhaSegura.Length -eq 0) { throw 'A senha do PostgreSQL nao foi informada.' }
        $senhaBanco = [System.Net.NetworkCredential]::new('', $senhaSegura).Password
        $senhaParaRedacao = $senhaBanco
        $prefixoLogsBackend = Join-Path $env:TEMP ('MarcenWork-backend-' + [guid]::NewGuid().ToString('N'))
        $stdoutBackend = $prefixoLogsBackend + '.stdout.log'
        $stderrBackend = $prefixoLogsBackend + '.stderr.log'

        $env:MW_INSTANCIA = $instancia
        $env:DB_USER = $usuarioBanco
        $env:DB_PASSWORD = $senhaBanco
        try {
            $argumentos = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ('"' + (Join-Path $PSScriptRoot 'INICIAR_BACKEND_TESTE.ps1') + '"'))
            $backend = Start-Process -FilePath 'powershell.exe' -ArgumentList $argumentos -WorkingDirectory $PSScriptRoot -RedirectStandardOutput $stdoutBackend -RedirectStandardError $stderrBackend -WindowStyle Hidden -PassThru
        } finally {
            Remove-Item Env:MW_INSTANCIA -ErrorAction SilentlyContinue
            Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
            Remove-Item Env:DB_USER -ErrorAction SilentlyContinue
            Remove-Variable senhaBanco, senhaSegura -ErrorAction SilentlyContinue
        }

        Write-Host 'Aguardando a API e confirmacao do banco marcenwork_test...'
        $apiPronta = $false
        for ($tentativa = 0; $tentativa -lt 120; $tentativa++) {
            Start-Sleep -Seconds 1
            if ($backend.HasExited) {
                $backend.Refresh()
                $registrosBackend = Get-StartupLogs $stdoutBackend $stderrBackend 'Backend' $senhaParaRedacao
                Remove-Item $stdoutBackend, $stderrBackend -Force -ErrorAction SilentlyContinue
                Remove-Variable senhaParaRedacao -ErrorAction SilentlyContinue
                if ([string]::IsNullOrWhiteSpace($registrosBackend)) {
                    throw "O backend encerrou durante a inicializacao (codigo $($backend.ExitCode)) sem gerar registros de saida."
                }
                throw "O backend encerrou durante a inicializacao (codigo $($backend.ExitCode)). Registros do backend:`r`n$registrosBackend"
            }
            if (Test-ApiMarcenWork) { $apiPronta = $true; break }
        }
        if (-not $apiPronta) {
            $registrosBackend = Get-StartupLogs $stdoutBackend $stderrBackend 'Backend' $senhaParaRedacao
            Remove-Variable senhaParaRedacao -ErrorAction SilentlyContinue
            $detalhesBackend = if ([string]::IsNullOrWhiteSpace($registrosBackend)) { 'Os registros temporarios ainda nao puderam ser lidos.' } else { "`r`nRegistros do backend:`r`n$registrosBackend" }
            throw "A API nao confirmou marcenwork_test em 120 segundos. O backend (PID $($backend.Id)) foi mantido em execucao para verificacao.$detalhesBackend"
        }
        Remove-Variable senhaParaRedacao -ErrorAction SilentlyContinue
        Write-Host 'API respondendo e banco confirmado: marcenwork_test.'
    } else {
        Write-Host 'API ja ativa e confirmada no banco marcenwork_test; sera reutilizada.'
    }

    $frontendJaIniciado = $false
    foreach ($porta in @(5500, 5501)) {
        $frontendPort = $porta
        $frontendUrl = "http://localhost:$frontendPort/01-login.html"
        if (Test-FrontendMarcenWork) {
            $frontendJaIniciado = $true
            break
        }
    }

    if (-not $frontendJaIniciado) {
        $frontendPort = $null
        foreach ($porta in @(5500, 5501)) {
            if (-not (Test-PortaTcp $porta)) {
                $frontendPort = $porta
                break
            }
        }
        if ($null -eq $frontendPort) {
            throw 'As portas 5500 e 5501 estao ocupadas por outros servidores. Feche um deles e tente novamente; nenhum processo foi encerrado.'
        }
        $frontendUrl = "http://localhost:$frontendPort/01-login.html"
        if ($frontendPort -ne 5500) {
            Write-Host "A porta 5500 esta ocupada; usando a porta local alternativa $frontendPort."
        }

    }

    $frontendOrigin = "http://localhost:$frontendPort"
    if (-not (Test-ApiFrontendOrigin $frontendOrigin)) {
        throw "A API atual nao permite a origem $frontendOrigin. Reinicie o backend com a configuracao atualizada antes de tentar novamente."
    }

    if (-not $frontendJaIniciado) {
        $scriptServidor = Join-Path $PSScriptRoot 'INICIAR_MARCENWORK.ps1'
        $powershellPath = (Get-Command powershell.exe -ErrorAction Stop).Source
        $startInfo = New-Object System.Diagnostics.ProcessStartInfo
        $startInfo.FileName = $powershellPath
        $startInfo.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $scriptServidor + '" -ServirFrontend -PortaFrontend ' + $frontendPort
        $startInfo.WorkingDirectory = $PSScriptRoot
        $startInfo.UseShellExecute = $false
        $startInfo.CreateNoWindow = $true
        $startInfo.RedirectStandardOutput = $true
        $startInfo.RedirectStandardError = $true
        $frontend = New-Object System.Diagnostics.Process
        $frontend.StartInfo = $startInfo
        if (-not $frontend.Start()) { throw 'Nao foi possivel iniciar o processo do frontend.' }
        $stdoutFrontend = $frontend.StandardOutput.ReadToEndAsync()
        $stderrFrontend = $frontend.StandardError.ReadToEndAsync()
        $frontendPronto = $false
        for ($tentativa = 0; $tentativa -lt 30; $tentativa++) {
            Start-Sleep -Milliseconds 500
            if ($frontend.HasExited) {
                $frontend.Refresh()
                $frontend.WaitForExit()
                $logsFrontend = Get-FrontendStartupLogs $stdoutFrontend $stderrFrontend -Wait
                if ([string]::IsNullOrWhiteSpace($logsFrontend)) { throw "O servidor local do frontend encerrou (codigo $($frontend.ExitCode)) sem gerar registros." }
                throw "O servidor local do frontend encerrou (codigo $($frontend.ExitCode)):`r`n$logsFrontend"
            }
            if (Test-FrontendMarcenWork) { $frontendPronto = $true; break }
        }
        if (-not $frontendPronto) {
            $logsFrontend = Get-FrontendStartupLogs $stdoutFrontend $stderrFrontend
            $detalhesFrontend = if ([string]::IsNullOrWhiteSpace($logsFrontend)) { 'Sem registros de inicializacao.' } else { "`r`n$logsFrontend" }
            throw "O frontend nao respondeu em $frontendUrl. Processo iniciado: PID $($frontend.Id).$detalhesFrontend"
        }
        $frontend.Refresh()
        if ($frontend.HasExited) {
            $frontend.WaitForExit()
            $logsFrontend = Get-FrontendStartupLogs $stdoutFrontend $stderrFrontend -Wait
            throw "O servidor local do frontend encerrou logo apos iniciar:`r`n$logsFrontend"
        }
        $frontend.Dispose()
        Write-Host 'Servidor local do frontend iniciado e pagina de login verificada.'
    } else {
        Write-Host "Frontend ja ativo na porta $frontendPort e confirmado; sera reutilizado."
    }

    Start-Process $frontendUrl
    Write-Host "Login aberto no navegador: $frontendUrl"
    exit 0
} catch {
    Write-Host "ERRO: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
