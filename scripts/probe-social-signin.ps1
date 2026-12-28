# Verifies the social sign-in implementation.
#
#   powershell -NoProfile -File scripts/probe-social-signin.ps1
#
# Works with or without provider credentials:
#  - unconfigured, it checks the honest-refusal path
#  - configured, it checks the authorize redirect is correctly formed
# Either way it checks the CSRF, PKCE, and open-redirect defences on the callback.
#
# ASCII only: Windows PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

$base = if ($env:MEASURE_BASE) { $env:MEASURE_BASE } else { 'http://localhost:3000' }
$pass = 0
$fail = 0

# Read .env so the leak check can compare against real secret values.
$envMap = @{}
if (Test-Path '.env') {
    foreach ($line in Get-Content '.env') {
        if ($line -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$') {
            $envMap[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
        }
    }
}

function Report {
    param([bool]$Ok, [string]$Name, [string]$Detail = '')
    if ($Ok) { $script:pass++ } else { $script:fail++ }
    Write-Output ("{0}  {1,-58} {2}" -f $(if ($Ok) { 'PASS' } else { 'FAIL' }), $Name, $Detail)
}

# Returns status plus the Location header, without following redirects.
function Get-Raw {
    param([string]$Path)
    try {
        $request = [System.Net.HttpWebRequest]::Create("$base$Path")
        $request.AllowAutoRedirect = $false
        $request.Method = 'GET'
        $request.Timeout = 60000
        $response = $request.GetResponse()
        $status = [int]$response.StatusCode
        $location = $response.Headers['Location']
        $response.Close()
        return @{ Status = $status; Location = $location }
    }
    catch [System.Net.WebException] {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
            $location = $_.Exception.Response.Headers['Location']
            return @{ Status = $status; Location = $location }
        }
        return @{ Status = 0; Location = $null }
    }
}

Write-Output '--- provider readiness ---'
$readiness = $null
try {
    $readiness = (Invoke-WebRequest -Uri "$base/api/auth/oauth/providers" -UseBasicParsing -TimeoutSec 120).Content | ConvertFrom-Json
    Report $true 'readiness endpoint responds'
}
catch {
    Report $false 'readiness endpoint responds' $_.Exception.Message
}

if ($readiness) {
    foreach ($id in @('google', 'facebook', 'microsoft')) {
        $entry = $readiness.providers | Where-Object { $_.id -eq $id }
        Report ($null -ne $entry) "$id is listed"
        if ($entry) {
            $state = if ($entry.available) { 'configured' } else { "not configured: $($entry.missing -join ', ')" }
            Write-Output ("       {0,-12} {1}" -f $id, $state)
        }
    }

    # The payload may name the variables it needs; it must never carry a value.
    # Checked against the real environment rather than by string-sniffing: an
    # earlier version matched the *variable name* AUTH_GOOGLE_CLIENT_SECRET,
    # because PowerShell's -match is case-insensitive.
    $raw = ($readiness | ConvertTo-Json -Depth 6)

    $secretValues = @()
    foreach ($name in @('AUTH_GOOGLE_CLIENT_SECRET', 'AUTH_FACEBOOK_CLIENT_SECRET', 'AUTH_MICROSOFT_CLIENT_SECRET')) {
        $value = $envMap[$name]
        if ($value -and $value.Length -ge 6) { $secretValues += $value }
    }

    $leakedValues = @($secretValues | Where-Object { $raw.Contains($_) })
    # A JSON property actually holding a secret would be named like this.
    $leakedKeys = @('"clientSecret"', '"client_secret"', '"secret"') | Where-Object { $raw -cmatch [regex]::Escape($_) }

    $detail = if ($secretValues.Count -eq 0) { 'no secrets set locally, key-shape check only' } else { "$($secretValues.Count) configured secret(s) checked" }
    Report (($leakedValues.Count -eq 0) -and ($leakedKeys.Count -eq 0)) 'readiness payload carries no secret values' $detail
}

Write-Output ''
Write-Output '--- authorize redirect ---'
foreach ($id in @('google', 'facebook', 'microsoft')) {
    $entry = if ($readiness) { $readiness.providers | Where-Object { $_.id -eq $id } } else { $null }
    $result = Get-Raw "/api/auth/oauth/$id/start"

    if ($entry -and $entry.available) {
        # Configured: must 302 to the provider with state + PKCE (PKCE for OIDC).
        $isRedirect = $result.Status -eq 302 -or $result.Status -eq 307
        $location = [string]$result.Location
        $hasState = $location -match 'state='
        $hasChallenge = $location -match 'code_challenge='
        $toProvider = $location -notmatch '/login'
        Report ($isRedirect -and $toProvider -and $hasState -and $hasChallenge) `
            "$id start redirects to provider with state + PKCE" "HTTP $($result.Status)"
    }
    else {
        # Unconfigured: must bounce back to /login with a readable reason,
        # never to the provider.
        $toLogin = ([string]$result.Location) -match '/login\?error='
        Report (($result.Status -eq 302 -or $result.Status -eq 307) -and $toLogin) `
            "$id start refuses cleanly to /login" "HTTP $($result.Status)"
    }
}

$unknown = Get-Raw '/api/auth/oauth/nonsense/start'
Report ((([string]$unknown.Location) -match '/login\?error=')) 'unknown provider refuses' "HTTP $($unknown.Status)"

Write-Output ''
Write-Output '--- callback defences ---'
# No state, no code: must refuse.
$bare = Get-Raw '/api/auth/oauth/google/callback'
Report ((([string]$bare.Location) -match '/login\?error=')) 'callback without code or state refuses'

# A forged state with no flow cookie must refuse: this is the CSRF check.
$forged = Get-Raw '/api/auth/oauth/google/callback?code=fake-code&state=forged-state'
Report ((([string]$forged.Location) -match '/login\?error=')) 'callback with forged state refuses (no flow cookie)'

# A user declining consent must produce a cancelled message, not a crash.
$denied = Get-Raw '/api/auth/oauth/google/callback?error=access_denied'
Report ((([string]$denied.Location) -match '/login\?error=')) 'callback handles access_denied'

# The post-login destination must not be usable as an open redirect.
$openRedirect = Get-Raw '/api/auth/oauth/google/start?next=https://evil.example.com'
$location = [string]$openRedirect.Location
Report ($location -notmatch 'evil\.example\.com') 'next= cannot smuggle an external origin'

Write-Output ''
Write-Output '--- login page surfaces the reason ---'
try {
    $page = (Invoke-WebRequest -Uri "$base/login?error=Test+message+shown" -UseBasicParsing -TimeoutSec 120).Content
    Report ($page -match 'Test message shown') 'login renders the error query parameter'
}
catch {
    Report $false 'login renders the error query parameter' $_.Exception.Message
}

Write-Output ''
Write-Output "$pass passed, $fail failed"
if ($fail -gt 0) { exit 1 }
