# Warm server response timings for the main pages, as a guide to where time goes.
#
#   powershell -NoProfile -File scripts/measure-pages.ps1
#
# Prefer a production build; `next dev` compiles per route and caches no renders,
# so dev numbers are only useful as relative comparisons:
#
#   npm run build:web ; npm run start:web
#   $env:MEASURE_BASE = 'http://localhost:3000'
#
# NOTE: ASCII only. Windows PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI,
# which mangles multi-byte punctuation and can break parsing.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

# Seeded credentials come from .env (see scripts/seed-credentials.ps1).
. "$PSScriptRoot\seed-credentials.ps1"
$creds = Get-SeedCredentials
Assert-SeedCredentials -Credentials $creds -Require @('DemoPassword')

$base = if ($env:MEASURE_BASE) { $env:MEASURE_BASE } else { 'http://localhost:3000' }
$email = $creds.DemoEmail
$password = $creds.DemoPassword

$authenticated = $false
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
try {
    $loginBody = @{ email = $email; password = $password } | ConvertTo-Json
    $null = Invoke-WebRequest -Uri "$base/api/auth/login" -Method POST -Body $loginBody -ContentType 'application/json' -WebSession $session -UseBasicParsing -TimeoutSec 180
    # A 200 with no cookie would still measure the /login redirect, so check both.
    $authenticated = $session.Cookies.Count -gt 0
    if (-not $authenticated) {
        Write-Output "Login returned 200 but set no cookie. Dashboard rows are redirects."
    }
}
catch {
    $status = 0
    if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
    Write-Output "Could not sign in as $email (HTTP $status). Dashboard rows are redirects."
}

$paths = @('/', '/login', '/signup', '/dashboard', '/dashboard/content', '/dashboard/billing', '/dashboard/create')
$results = New-Object System.Collections.Generic.List[string]

foreach ($path in $paths) {
    $bytes = 0

    # Discard the first hit: in dev it pays the route's compile cost.
    try { $null = Invoke-WebRequest -Uri "$base$path" -WebSession $session -UseBasicParsing -TimeoutSec 240 } catch { }

    $samples = @()
    for ($i = 0; $i -lt 3; $i++) {
        try {
            $watch = [System.Diagnostics.Stopwatch]::StartNew()
            $response = Invoke-WebRequest -Uri "$base$path" -WebSession $session -UseBasicParsing -TimeoutSec 240
            $watch.Stop()
            $samples += [int]$watch.ElapsedMilliseconds
            $bytes = $response.Content.Length
        }
        catch {
            $samples += -1
        }
    }

    $valid = @($samples | Where-Object { $_ -ge 0 })
    $average = -1
    if ($valid.Count -gt 0) { $average = [math]::Round(($valid | Measure-Object -Average).Average) }

    # A small body on a /dashboard path means the redirect to /login, not the page.
    $flag = ''
    if ($path.StartsWith('/dashboard') -and -not $authenticated) { $flag = '  (redirect, not signed in)' }

    $results.Add(("{0,-26} avg {1,6} ms   samples {2,-18} {3,5} KB{4}" -f $path, $average, ($samples -join '/'), [math]::Round($bytes / 1024), $flag))
}

$results | ForEach-Object { Write-Output $_ }
Write-Output ''
if ($authenticated) {
    Write-Output "Signed in as $email, so the dashboard rows are real page renders."
}
Write-Output 'Dev numbers are relative only. A production build is the figure that matters.'
