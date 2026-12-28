# Probes every page and API route behind a real authenticated session.
# Usage: powershell -NoProfile -File scripts/probe-routes.ps1 -Target admin|client
param(
  [ValidateSet('admin', 'client')]
  [string]$Target = 'client'
)

$ErrorActionPreference = 'Continue'
# Invoke-WebRequest's progress stream floods the transcript on Windows PowerShell.
$ProgressPreference = 'SilentlyContinue'
# Seeded credentials come from .env (see scripts/seed-credentials.ps1).
. "$PSScriptRoot\seed-credentials.ps1"
$creds = Get-SeedCredentials
Assert-SeedCredentials -Credentials $creds -Require @('DemoPassword','AdminPassword')

if ($Target -eq 'admin') {
  $base = 'http://localhost:4000'
  $email = $creds.AdminEmail
  $password = $creds.AdminPassword
  $paths = @(
    '/dashboard', '/users', '/content', '/jobs', '/analytics', '/audit',
    '/providers', '/routing', '/prompts', '/templates', '/health', '/integrations',
    '/plans', '/usage', '/credits', '/contact-requests', '/testimonials',
    '/design', '/feature-flags', '/system', '/security', '/admins',
    '/api/users', '/api/content', '/api/jobs', '/api/analytics', '/api/audit',
    '/api/providers', '/api/routing', '/api/prompts', '/api/templates',
    '/api/health-report', '/api/integrations', '/api/plans', '/api/usage',
    '/api/credits', '/api/contact-requests', '/api/testimonials', '/api/theme',
    '/api/feature-flags', '/api/system-settings', '/api/security', '/api/admins'
  )
}
else {
  $base = 'http://localhost:3000'
  $email = $creds.DemoEmail
  $password = $creds.DemoPassword
  $paths = @(
    '/dashboard', '/dashboard/getting-started', '/dashboard/activity',
    '/dashboard/create', '/dashboard/create/video', '/dashboard/create/structured',
    '/dashboard/content', '/dashboard/content/create', '/dashboard/content/creative',
    '/dashboard/calendar', '/dashboard/automation', '/dashboard/brand',
    '/dashboard/social', '/dashboard/analytics', '/dashboard/billing',
    '/dashboard/settings', '/dashboard/settings/billing',
    '/api/account', '/api/billing/summary', '/api/automations',
    '/api/analytics/summary', '/api/brand', '/api/social/accounts',
    '/api/posts', '/api/audit', '/api/workspace/overview', '/api/theme'
  )
}

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$loginBody = @{ email = $email; password = $password } | ConvertTo-Json

$results = New-Object System.Collections.Generic.List[string]
$pass = 0
$fail = 0

try {
  $login = Invoke-WebRequest -Uri "$base/api/auth/login" -Method POST -Body $loginBody `
    -ContentType 'application/json' -WebSession $session -UseBasicParsing -TimeoutSec 120
  $results.Add("PASS  login as $email (HTTP $($login.StatusCode))")
  $pass++
}
catch {
  Write-Output "FAIL  login as $email -- $($_.Exception.Message)"
  exit 1
}

foreach ($path in $paths) {
  $code = $null
  $note = ''
  try {
    $response = Invoke-WebRequest -Uri "$base$path" -WebSession $session -UseBasicParsing -TimeoutSec 180
    $code = [int]$response.StatusCode
  }
  catch {
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode.value__ }
    else { $note = $_.Exception.Message }
  }

  if ($code -eq 200) {
    $results.Add("PASS  $code  $path")
    $pass++
  }
  else {
    $results.Add("FAIL  $code  $path  $note")
    $fail++
  }
}

$results | ForEach-Object { Write-Output $_ }
Write-Output ''
Write-Output "$Target totals: $pass passed, $fail failed"
if ($fail -gt 0) { exit 1 }
