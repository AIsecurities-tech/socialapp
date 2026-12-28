# Starts the whole stack and does not return until it is actually serving.
#
#   npm run start:all          (or)  powershell -NoProfile -File scripts/start-all.ps1
#   npm run start:all -- -Stop       stop everything
#
# Each app runs in its own window so its log stays readable. Docker infra is
# brought up first, stale port holders are cleared, then health is polled until
# every surface answers.
#
# ASCII only: Windows PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI.
param(
    [switch]$Stop,
    [switch]$SkipInfra
)

$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot

# A leftover AUTH_* in the launching shell is inherited by every child process.
# That is how placeholder OAuth credentials once reached a running server and
# produced a Google "401 invalid_client" page on a deployment that had none
# configured. Start from the values in .env only.
$inherited = Get-ChildItem Env: | Where-Object { $_.Name -like 'AUTH_*' -and $_.Name -ne 'AUTH_SECRET' }
foreach ($entry in $inherited) {
    Write-Host "  clearing inherited $($entry.Name) from this shell" -ForegroundColor Yellow
    Remove-Item "Env:$($entry.Name)" -ErrorAction SilentlyContinue
}

function Stop-Port {
    param([int]$Port)
    $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($pid in ($connections.OwningProcess | Sort-Object -Unique)) {
        Write-Host "  freeing port $Port (PID $pid)" -ForegroundColor Yellow
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
}

function Stop-Stack {
    Write-Host "Stopping application processes..." -ForegroundColor Cyan
    Stop-Port 3000
    Stop-Port 4000
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
        Where-Object { $_.CommandLine -and $_.CommandLine -like '*worker-entry*' } |
        ForEach-Object {
            Write-Host "  stopping worker (PID $($_.ProcessId))" -ForegroundColor Yellow
            Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        }
    Start-Sleep -Seconds 2
}

if ($Stop) {
    Stop-Stack
    Write-Host "Stopped. Docker infra left running; use npm run infra:down to stop it too." -ForegroundColor Green
    exit 0
}

# ---------------------------------------------------------------- infra ----
if (-not $SkipInfra) {
    Write-Host "Ensuring Postgres and Redis are up..." -ForegroundColor Cyan
    Push-Location $root
    docker compose -f docker-compose.infra.yml up -d 2>&1 | Out-Null
    Pop-Location

    $healthy = $false
    for ($i = 0; $i -lt 30; $i++) {
        $status = docker ps --filter 'name=socialapp-postgres' --format '{{.Status}}' 2>&1
        if ("$status" -match 'healthy') { $healthy = $true; break }
        Start-Sleep -Seconds 2
    }
    if ($healthy) { Write-Host "  database healthy" -ForegroundColor Green }
    else { Write-Host "  database did not report healthy; continuing anyway" -ForegroundColor Yellow }
}

# ------------------------------------------------------------ processes ----
Stop-Stack

$targets = @(
    @{ Name = 'web';    Command = 'npm run dev --workspace=apps/web' },
    @{ Name = 'admin';  Command = 'npm run dev --workspace=apps/admin' },
    @{ Name = 'worker'; Command = 'npm run worker' }
)

Write-Host "Starting application processes..." -ForegroundColor Cyan
foreach ($target in $targets) {
    Write-Host "  launching $($target.Name)" -ForegroundColor Yellow
    Start-Process -FilePath 'powershell.exe' `
        -ArgumentList '-NoExit', '-NoProfile', '-Command', "Set-Location '$root'; $($target.Command)" `
        -WindowStyle Normal | Out-Null
}

# -------------------------------------------------------------- verify ----
Write-Host "Waiting for health checks..." -ForegroundColor Cyan

function Wait-Url {
    param([string]$Url, [string]$Label, [int]$TimeoutSeconds = 180)
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 15
            if ([int]$response.StatusCode -eq 200) {
                Write-Host "  $Label is up" -ForegroundColor Green
                return $true
            }
        }
        catch { }
        Start-Sleep -Seconds 3
    }
    Write-Host "  $Label did NOT come up within $TimeoutSeconds s" -ForegroundColor Red
    return $false
}

$webUp = Wait-Url 'http://localhost:3000/api/health' 'client app (3000)'
$adminUp = Wait-Url 'http://localhost:4000/api/health' 'admin app (4000)'

Write-Host ''
if ($webUp -and $adminUp) {
    Write-Host 'Stack is running.' -ForegroundColor Green
    Write-Host '  Client: http://localhost:3000'
    Write-Host '  Admin:  http://localhost:4000'
    Write-Host ''
    Write-Host 'Credentials are in .env (SEED_DEMO_* and SEED_ADMIN_*).'
    Write-Host 'If a sign-in is refused, run:'
    Write-Host '  npx tsx --env-file-if-exists=.env scripts/diagnose-login.mts'
    exit 0
}

Write-Host 'Stack did not start cleanly. Check the app windows for the error.' -ForegroundColor Red
exit 1
