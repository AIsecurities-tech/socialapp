# Inspects the authorize redirect that beginFlow() produces.
#
# Run against a dev server started with placeholder AUTH_* credentials, which
# makes each provider "available" and exercises the configured branch without
# needing a real OAuth app:
#
#   $env:AUTH_GOOGLE_CLIENT_ID='probe-id'; $env:AUTH_GOOGLE_CLIENT_SECRET='probe-secret'
#   npm run dev:web
#   powershell -NoProfile -File scripts/probe-oauth-redirect.ps1
#
# ASCII only: Windows PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

$base = if ($env:MEASURE_BASE) { $env:MEASURE_BASE } else { 'http://localhost:3000' }
$pass = 0
$fail = 0

function Report {
    param([bool]$Ok, [string]$Name, [string]$Detail = '')
    if ($Ok) { $script:pass++ } else { $script:fail++ }
    Write-Output ("{0}  {1,-56} {2}" -f $(if ($Ok) { 'PASS' } else { 'FAIL' }), $Name, $Detail)
}

$expected = @{
    google    = @{ Host = 'accounts.google.com';        Pkce = $true; Oidc = $true }
    facebook  = @{ Host = 'www.facebook.com';           Pkce = $true; Oidc = $false }
    microsoft = @{ Host = 'login.microsoftonline.com';  Pkce = $true; Oidc = $true }
}

foreach ($id in @('google', 'facebook', 'microsoft')) {
    Write-Output ''
    Write-Output "--- $id ---"

    $status = 0
    $location = $null
    $setCookie = $null
    try {
        $request = [System.Net.HttpWebRequest]::Create("$base/api/auth/oauth/$id/start")
        $request.AllowAutoRedirect = $false
        $request.Timeout = 60000
        $response = $request.GetResponse()
        $status = [int]$response.StatusCode
        $location = $response.Headers['Location']
        $setCookie = $response.Headers['Set-Cookie']
        $response.Close()
    }
    catch [System.Net.WebException] {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
            $location = $_.Exception.Response.Headers['Location']
            $setCookie = $_.Exception.Response.Headers['Set-Cookie']
        }
    }

    $location = [string]$location
    if ($location -match '/login\?error=') {
        Report $false "$id is configured" "still refusing: $location"
        continue
    }

    Report (($status -eq 302) -or ($status -eq 307)) "$id redirects" "HTTP $status"

    $uri = $null
    try { $uri = [System.Uri]$location } catch { }
    if (-not $uri) {
        Report $false "$id Location is a valid absolute URL" $location
        continue
    }

    Report ($uri.Host -eq $expected[$id].Host) "$id points at the provider" $uri.Host
    Report ($uri.Scheme -eq 'https') "$id uses https"

    $query = [System.Web.HttpUtility]::ParseQueryString($uri.Query)
    $get = { param($key) [string]$query[$key] }

    Report ((& $get 'client_id').Length -gt 0) "$id sends client_id"
    Report ((& $get 'response_type') -eq 'code') "$id uses the authorization code flow"
    Report ((& $get 'state').Length -ge 16) "$id sends a long random state" "$((& $get 'state').Length) chars"
    Report ((& $get 'redirect_uri') -eq "$base/api/auth/oauth/$id/callback") "$id redirect_uri matches the callback" (& $get 'redirect_uri')

    if ($expected[$id].Pkce) {
        Report ((& $get 'code_challenge').Length -ge 32) "$id sends a PKCE challenge"
        Report ((& $get 'code_challenge_method') -eq 'S256') "$id uses S256, not plain"
    }

    if ($expected[$id].Oidc) {
        Report ((& $get 'nonce').Length -ge 16) "$id sends a nonce"
        Report ((& $get 'scope') -match 'openid') "$id requests the openid scope"
    }
    Report ((& $get 'scope') -match 'email') "$id requests the email scope"

    # The flow cookie must be set, HttpOnly, and scoped so it returns on the
    # provider's top-level redirect.
    $cookie = [string]$setCookie
    Report ($cookie -match 'socialapp_oauth_flow=') "$id sets the flow cookie"
    Report ($cookie -match '(?i)HttpOnly') "$id flow cookie is HttpOnly"
    Report ($cookie -match '(?i)SameSite=Lax') "$id flow cookie is SameSite=Lax"

    # The verifier must never leave the server.
    Report (-not ($location -match 'code_verifier')) "$id does not leak the PKCE verifier"
    Report (-not ($cookie -match 'probe-.*-secret-value')) "$id does not put the client secret in a cookie"
}

Write-Output ''
Write-Output "$pass passed, $fail failed"
if ($fail -gt 0) { exit 1 }
