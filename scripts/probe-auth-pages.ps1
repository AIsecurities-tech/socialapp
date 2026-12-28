# Checks the auth surfaces: both pages render, the OAuth readiness endpoint
# reports honestly, and an unconfigured provider refuses rather than redirecting.
#
#   powershell -NoProfile -File scripts/probe-auth-pages.ps1
#
# ASCII only: Windows PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

. "$PSScriptRoot\seed-credentials.ps1"
$creds = Get-SeedCredentials
Assert-SeedCredentials -Credentials $creds -Require @('DemoPassword')

$base = if ($env:MEASURE_BASE) { $env:MEASURE_BASE } else { 'http://localhost:3000' }
$pass = 0
$fail = 0

function Check-Status {
    param(
        [string]$Path,
        [int[]]$Expect,
        [string]$Method = 'GET',
        [string]$MustContain = $null,
        # Invoke-WebRequest follows redirects by default, which turned a 307 to
        # /login into a reported 200. Set this to assert on the redirect itself.
        [switch]$NoRedirect,
        [string]$LocationMatches = $null
    )

    $status = 0
    $body = ''
    $location = ''

    if ($NoRedirect) {
        try {
            $request = [System.Net.HttpWebRequest]::Create("$base$Path")
            $request.AllowAutoRedirect = $false
            $request.Method = $Method
            $request.Timeout = 300000
            $response = $request.GetResponse()
            $status = [int]$response.StatusCode
            $location = [string]$response.Headers['Location']
            $response.Close()
        }
        catch [System.Net.WebException] {
            if ($_.Exception.Response) {
                $status = [int]$_.Exception.Response.StatusCode
                $location = [string]$_.Exception.Response.Headers['Location']
            }
        }
    }
    else {
        try {
            $response = Invoke-WebRequest -Uri "$base$Path" -Method $Method -UseBasicParsing -TimeoutSec 300
            $status = [int]$response.StatusCode
            $body = [string]$response.Content
        }
        catch {
            if ($_.Exception.Response) {
                $status = [int]$_.Exception.Response.StatusCode
                try {
                    $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                    $body = $reader.ReadToEnd()
                }
                catch { }
            }
        }
    }

    $ok = $Expect -contains $status
    $note = ''
    if (-not $ok) { $note = "got $status" }
    if ($ok -and $MustContain -and ($body -notmatch [regex]::Escape($MustContain))) {
        $ok = $false
        $note = "missing '$MustContain'"
    }
    if ($ok -and $LocationMatches -and ($location -notmatch $LocationMatches)) {
        $ok = $false
        $note = "Location '$location' does not match /$LocationMatches/"
    }

    if ($ok) { $script:pass++ } else { $script:fail++ }
    Write-Output ("{0}  {1,4}  {2,-42} {3}" -f $(if ($ok) { 'PASS' } else { 'FAIL' }), $status, $Path, $note)
}

Write-Output '--- pages ---'
Check-Status -Path '/login'  -Expect @(200) -MustContain 'Sign in'
Check-Status -Path '/login'  -Expect @(200) -MustContain 'How It Works'   # left-side menu
Check-Status -Path '/signup' -Expect @(200) -MustContain 'Create your account'

Write-Output ''
Write-Output '--- social sign-in readiness ---'
Check-Status -Path '/api/auth/oauth/providers' -Expect @(200) -MustContain 'google'
Check-Status -Path '/api/auth/oauth/providers' -Expect @(200) -MustContain 'facebook'
Check-Status -Path '/api/auth/oauth/providers' -Expect @(200) -MustContain 'microsoft'

Write-Output ''
Write-Output '--- start always redirects, never 500s ---'
# Configured, it goes to the provider; unconfigured, back to /login with a reason.
# Either way it is a redirect, and it must never reach the provider by accident.
Check-Status -Path '/api/auth/oauth/google/start'    -Expect @(302, 307) -NoRedirect
Check-Status -Path '/api/auth/oauth/facebook/start'  -Expect @(302, 307) -NoRedirect
Check-Status -Path '/api/auth/oauth/microsoft/start' -Expect @(302, 307) -NoRedirect
# An unknown provider must bounce to /login, never anywhere off-site.
Check-Status -Path '/api/auth/oauth/nonsense/start'  -Expect @(302, 307) -NoRedirect -LocationMatches '/login\?error='

Write-Output ''
Write-Output '--- callback refuses a forged or absent flow ---'
Check-Status -Path '/api/auth/oauth/google/callback' -Expect @(302, 307) -NoRedirect -LocationMatches '/login\?error='
Check-Status -Path '/api/auth/oauth/google/callback?code=fake&state=forged' -Expect @(302, 307) -NoRedirect -LocationMatches '/login\?error='

Write-Output ''
Write-Output '--- password sign-in still works ---'
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$loginBody = @{ email = $creds.DemoEmail; password = $creds.DemoPassword } | ConvertTo-Json
try {
    $login = Invoke-WebRequest -Uri "$base/api/auth/login" -Method POST -Body $loginBody -ContentType 'application/json' -WebSession $session -UseBasicParsing -TimeoutSec 180
    if ([int]$login.StatusCode -eq 200 -and $session.Cookies.Count -gt 0) {
        $pass++
        Write-Output ("PASS   200  {0,-42} cookie set" -f '/api/auth/login')
    }
    else {
        $fail++
        Write-Output ("FAIL  {0,4}  {1,-42} no cookie" -f [int]$login.StatusCode, '/api/auth/login')
    }
}
catch {
    $fail++
    $status = 0
    if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
    Write-Output ("FAIL  {0,4}  {1,-42} sign-in failed" -f $status, '/api/auth/login')
}

Write-Output ''
Write-Output "$pass passed, $fail failed"
if ($fail -gt 0) { exit 1 }
