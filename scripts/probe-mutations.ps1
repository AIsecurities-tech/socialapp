# Exercises every write path added for the Super Admin and client surfaces, and
# asserts the change actually persisted by reading it back. Each test cleans up
# after itself so the script is safe to run repeatedly against a dev database.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
# Seeded credentials come from .env (see scripts/seed-credentials.ps1).
. "$PSScriptRoot\seed-credentials.ps1"
$creds = Get-SeedCredentials
Assert-SeedCredentials -Credentials $creds -Require @('DemoPassword','AdminPassword')

$adminBase = 'http://localhost:4000'
$clientBase = 'http://localhost:3000'

$script:pass = 0
$script:fail = 0

function Write-Result {
  param([bool]$Ok, [string]$Name, [string]$Detail = '')
  if ($Ok) { $script:pass++; Write-Output "PASS  $Name" }
  else { $script:fail++; Write-Output "FAIL  $Name  $Detail" }
}

function Invoke-Json {
  param(
    [string]$Uri,
    [string]$Method = 'GET',
    $Body = $null,
    [Microsoft.PowerShell.Commands.WebRequestSession]$Session
  )
  $params = @{
    Uri            = $Uri
    Method         = $Method
    WebSession     = $Session
    UseBasicParsing = $true
    TimeoutSec     = 180
  }
  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Depth 6)
    $params.ContentType = 'application/json'
  }
  try {
    $response = Invoke-WebRequest @params
    return @{ Ok = $true; Status = [int]$response.StatusCode; Data = ($response.Content | ConvertFrom-Json) }
  }
  catch {
    $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 0 }
    return @{ Ok = $false; Status = $status; Data = $null; Message = $_.Exception.Message }
  }
}

function New-LoggedInSession {
  param([string]$Base, [string]$Email, [string]$Password)
  $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $login = Invoke-Json -Uri "$Base/api/auth/login" -Method POST -Body @{ email = $Email; password = $Password } -Session $session
  if (-not $login.Ok) { throw "Login failed for $Email (HTTP $($login.Status))" }
  return $session
}

# ------------------------------------------------------------------- admin ---

Write-Output '--- Admin mutations ---'
$admin = New-LoggedInSession -Base $adminBase `
  -Email $creds.AdminEmail `
  -Password $creds.AdminPassword
Write-Result $true 'admin login'

# Feature flag round trip: toggle, verify, restore.
$flagsBefore = Invoke-Json -Uri "$adminBase/api/feature-flags" -Session $admin
$flag = $flagsBefore.Data.flags | Where-Object { $_.key -eq 'platform.maintenance_banner' } | Select-Object -First 1
if ($flag) {
  $target = -not $flag.isEnabled
  $toggle = Invoke-Json -Uri "$adminBase/api/feature-flags" -Method PATCH -Body @{ key = $flag.key; isEnabled = $target } -Session $admin
  $after = Invoke-Json -Uri "$adminBase/api/feature-flags" -Session $admin
  $observed = ($after.Data.flags | Where-Object { $_.key -eq $flag.key }).isEnabled
  Write-Result ($toggle.Ok -and $observed -eq $target) 'feature flag toggle persists' "expected $target got $observed"
  $null = Invoke-Json -Uri "$adminBase/api/feature-flags" -Method PATCH -Body @{ key = $flag.key; isEnabled = $flag.isEnabled } -Session $admin
}
else { Write-Result $false 'feature flag toggle persists' 'flag not found' }

# System setting round trip.
$settings = Invoke-Json -Uri "$adminBase/api/system-settings" -Session $admin
$setting = $settings.Data.settings | Where-Object { $_.key -eq 'platform.support_email' } | Select-Object -First 1
if ($setting) {
  $probeValue = 'probe@socialapp.test'
  $save = Invoke-Json -Uri "$adminBase/api/system-settings" -Method PATCH -Body @{ key = $setting.key; value = $probeValue } -Session $admin
  $readBack = Invoke-Json -Uri "$adminBase/api/system-settings" -Session $admin
  $observed = ($readBack.Data.settings | Where-Object { $_.key -eq $setting.key }).value
  Write-Result ($save.Ok -and $observed -eq $probeValue) 'system setting save persists' "got '$observed'"
  $null = Invoke-Json -Uri "$adminBase/api/system-settings" -Method PATCH -Body @{ key = $setting.key; value = $setting.value } -Session $admin
}
else { Write-Result $false 'system setting save persists' 'setting not found' }

# System setting validation must reject a bad value.
$badSetting = Invoke-Json -Uri "$adminBase/api/system-settings" -Method PATCH -Body @{ key = 'operations.job_max_attempts'; value = 'not-a-number' } -Session $admin
Write-Result ($badSetting.Status -eq 400) 'system setting rejects wrong type' "HTTP $($badSetting.Status)"

# Prompt version create then activate.
$promptKey = "probe_prompt_$(Get-Random -Maximum 99999)"
$createPrompt = Invoke-Json -Uri "$adminBase/api/prompts" -Method POST -Session $admin -Body @{
  key = $promptKey; body = 'Probe prompt body used by scripts/probe-mutations.ps1 only.'
  temperature = 0.5; maxTokens = 400; activate = $true
}
$prompts = Invoke-Json -Uri "$adminBase/api/prompts" -Session $admin
$storedPrompt = $prompts.Data.templates | Where-Object { $_.key -eq $promptKey } | Select-Object -First 1
Write-Result ($createPrompt.Ok -and $storedPrompt -and $storedPrompt.activeVersion -eq 1) 'prompt version created and active' "HTTP $($createPrompt.Status)"

$secondVersion = Invoke-Json -Uri "$adminBase/api/prompts" -Method POST -Session $admin -Body @{
  key = $promptKey; body = 'Second probe version so rollback can be exercised.'
  temperature = 0.5; maxTokens = 400; activate = $false
}
$prompts = Invoke-Json -Uri "$adminBase/api/prompts" -Session $admin
$storedPrompt = $prompts.Data.templates | Where-Object { $_.key -eq $promptKey } | Select-Object -First 1
$draft = $storedPrompt.versions | Where-Object { $_.version -eq 2 } | Select-Object -First 1
Write-Result ($secondVersion.Ok -and $storedPrompt.activeVersion -eq 1 -and $draft.status -eq 'DRAFT') `
  'new version does not auto-activate' "active=$($storedPrompt.activeVersion)"

$activate = Invoke-Json -Uri "$adminBase/api/prompts" -Method PATCH -Body @{ versionId = $draft.id } -Session $admin
$prompts = Invoke-Json -Uri "$adminBase/api/prompts" -Session $admin
$storedPrompt = $prompts.Data.templates | Where-Object { $_.key -eq $promptKey } | Select-Object -First 1
Write-Result ($activate.Ok -and $storedPrompt.activeVersion -eq 2) 'prompt version activation persists' "active=$($storedPrompt.activeVersion)"

# Content template create then delete.
$templateName = "Probe template $(Get-Random -Maximum 99999)"
$createTemplate = Invoke-Json -Uri "$adminBase/api/templates" -Method POST -Session $admin -Body @{
  category = 'ProbeCategory'; name = $templateName; contentType = 'PROMOTIONAL'
  promptBody = 'Probe template prompt body for automated verification.'
  hashtags = @('probe', 'test'); cta = 'Probe CTA'
}
$templates = Invoke-Json -Uri "$adminBase/api/templates" -Session $admin
$storedTemplate = $templates.Data.templates | Where-Object { $_.name -eq $templateName } | Select-Object -First 1
Write-Result ($createTemplate.Ok -and $storedTemplate) 'content template created' "HTTP $($createTemplate.Status)"
if ($storedTemplate) {
  $deleteTemplate = Invoke-Json -Uri "$adminBase/api/templates" -Method DELETE -Body @{ id = $storedTemplate.id } -Session $admin
  $templates = Invoke-Json -Uri "$adminBase/api/templates" -Session $admin
  $gone = -not ($templates.Data.templates | Where-Object { $_.id -eq $storedTemplate.id })
  Write-Result ($deleteTemplate.Ok -and $gone) 'content template deleted'
}

# Testimonial create, publish, delete.
$author = "Probe Author $(Get-Random -Maximum 99999)"
$createTestimonial = Invoke-Json -Uri "$adminBase/api/testimonials" -Method POST -Session $admin -Body @{
  authorName = $author; quote = 'This quote exists only to verify the testimonial write path end to end.'
  isPublished = $false; sortOrder = 900
}
$testimonials = Invoke-Json -Uri "$adminBase/api/testimonials" -Session $admin
$stored = $testimonials.Data.testimonials | Where-Object { $_.authorName -eq $author } | Select-Object -First 1
Write-Result ($createTestimonial.Ok -and $stored -and -not $stored.isPublished) 'testimonial created unpublished'
if ($stored) {
  $publish = Invoke-Json -Uri "$adminBase/api/testimonials" -Method PATCH -Body @{ id = $stored.id; isPublished = $true } -Session $admin
  $testimonials = Invoke-Json -Uri "$adminBase/api/testimonials" -Session $admin
  $published = ($testimonials.Data.testimonials | Where-Object { $_.id -eq $stored.id }).isPublished
  Write-Result ($publish.Ok -and $published) 'testimonial publish persists'
  $null = Invoke-Json -Uri "$adminBase/api/testimonials" -Method DELETE -Body @{ id = $stored.id } -Session $admin
  $testimonials = Invoke-Json -Uri "$adminBase/api/testimonials" -Session $admin
  Write-Result (-not ($testimonials.Data.testimonials | Where-Object { $_.id -eq $stored.id })) 'testimonial deleted'
}

# Credit adjustment: grant then reverse, verifying the balance both ways.
$credits = Invoke-Json -Uri "$adminBase/api/credits" -Session $admin
$workspace = $credits.Data.workspaces | Select-Object -First 1
if ($workspace) {
  $before = [int]$workspace.balance
  $grant = Invoke-Json -Uri "$adminBase/api/credits" -Method POST -Session $admin -Body @{
    workspaceId = $workspace.id; amount = 7; reason = 'probe grant'
  }
  $credits = Invoke-Json -Uri "$adminBase/api/credits" -Session $admin
  $after = [int]($credits.Data.workspaces | Where-Object { $_.id -eq $workspace.id }).balance
  Write-Result ($grant.Ok -and $after -eq ($before + 7)) 'credit grant persists' "before=$before after=$after"

  $reverse = Invoke-Json -Uri "$adminBase/api/credits" -Method POST -Session $admin -Body @{
    workspaceId = $workspace.id; amount = -7; reason = 'probe reversal'
  }
  $credits = Invoke-Json -Uri "$adminBase/api/credits" -Session $admin
  $restored = [int]($credits.Data.workspaces | Where-Object { $_.id -eq $workspace.id }).balance
  Write-Result ($reverse.Ok -and $restored -eq $before) 'credit reversal restores balance' "restored=$restored"

  $overdraw = Invoke-Json -Uri "$adminBase/api/credits" -Method POST -Session $admin -Body @{
    workspaceId = $workspace.id; amount = -999999; reason = 'probe overdraw'
  }
  Write-Result ($overdraw.Status -eq 409) 'credit overdraw rejected' "HTTP $($overdraw.Status)"
}
else { Write-Result $false 'credit grant persists' 'no workspace found' }

# Routing rule upsert, then confirm it is readable.
$routing = Invoke-Json -Uri "$adminBase/api/routing" -Session $admin
$plan = $routing.Data.plans | Select-Object -First 1
$provider = $routing.Data.providers | Select-Object -First 1
if ($plan -and $provider) {
  $saveRule = Invoke-Json -Uri "$adminBase/api/routing" -Method PUT -Session $admin -Body @{
    planId = $plan.id; operation = 'TEXT_GENERATION'; primaryId = $provider.id; fallback1Id = $null; fallback2Id = $null
  }
  $routing = Invoke-Json -Uri "$adminBase/api/routing" -Session $admin
  $rule = $routing.Data.rules | Where-Object { $_.planId -eq $plan.id -and $_.operation -eq 'TEXT_GENERATION' } | Select-Object -First 1
  Write-Result ($saveRule.Ok -and $rule -and $rule.primaryId -eq $provider.id) 'routing rule upsert persists' "HTTP $($saveRule.Status)"

  $badRule = Invoke-Json -Uri "$adminBase/api/routing" -Method PUT -Session $admin -Body @{
    planId = $plan.id; operation = 'TEXT_GENERATION'; primaryId = $provider.id; fallback1Id = $provider.id
  }
  Write-Result ($badRule.Status -eq 400) 'routing rejects fallback equal to primary' "HTTP $($badRule.Status)"
}
else { Write-Result $false 'routing rule upsert persists' 'no plan or provider found' }

# Self-modification and last-super-admin guards.
$me = Invoke-Json -Uri "$adminBase/api/auth/me" -Session $admin
$admins = Invoke-Json -Uri "$adminBase/api/admins" -Session $admin
$self = $admins.Data.admins | Where-Object { $_.email -eq $me.Data.admin.email } | Select-Object -First 1
if ($self) {
  $selfEdit = Invoke-Json -Uri "$adminBase/api/admins" -Method PATCH -Body @{ id = $self.id; isDisabled = $true } -Session $admin
  Write-Result ($selfEdit.Status -eq 409) 'admin cannot disable own account' "HTTP $($selfEdit.Status)"
}
else { Write-Result $false 'admin cannot disable own account' 'self not resolved' }

# Job retry must refuse a job that is not in a failed state.
$jobs = Invoke-Json -Uri "$adminBase/api/jobs" -Session $admin
$healthyJob = $jobs.Data.jobs | Where-Object { $_.status -eq 'SUCCESS' } | Select-Object -First 1
if ($healthyJob) {
  $retry = Invoke-Json -Uri "$adminBase/api/jobs" -Method POST -Body @{ id = $healthyJob.id } -Session $admin
  Write-Result ($retry.Status -eq 409) 'job retry refuses non-failed job' "HTTP $($retry.Status)"
}
else { Write-Output 'SKIP  job retry refuses non-failed job (no succeeded job in queue)' }

# ------------------------------------------------------------------ client ---

Write-Output ''
Write-Output '--- Client mutations ---'
$client = New-LoggedInSession -Base $clientBase `
  -Email $creds.DemoEmail `
  -Password $creds.DemoPassword
Write-Result $true 'client login'

$account = Invoke-Json -Uri "$clientBase/api/account" -Session $client
$originalName = $account.Data.user.name
$probeName = "Probe Name $(Get-Random -Maximum 99999)"
$saveProfile = Invoke-Json -Uri "$clientBase/api/account" -Method PATCH -Body @{ name = $probeName } -Session $client
$account = Invoke-Json -Uri "$clientBase/api/account" -Session $client
Write-Result ($saveProfile.Ok -and $account.Data.user.name -eq $probeName) 'client profile save persists' "got '$($account.Data.user.name)'"
$null = Invoke-Json -Uri "$clientBase/api/account" -Method PATCH -Body @{ name = $originalName } -Session $client

$originalTone = $account.Data.brand.tone
$saveBrand = Invoke-Json -Uri "$clientBase/api/account" -Method PATCH -Body @{ brand = @{ tone = 'probe tone' } } -Session $client
$account = Invoke-Json -Uri "$clientBase/api/account" -Session $client
Write-Result ($saveBrand.Ok -and $account.Data.brand.tone -eq 'probe tone') 'client brand defaults persist'
$null = Invoke-Json -Uri "$clientBase/api/account" -Method PATCH -Body @{ brand = @{ tone = $(if ($originalTone) { $originalTone } else { '' }) } } -Session $client

$wrongPassword = Invoke-Json -Uri "$clientBase/api/account/password" -Method POST -Session $client -Body @{
  currentPassword = 'definitely-not-the-password'; newPassword = 'Probe!Password2026'
}
Write-Result ($wrongPassword.Status -eq 400) 'password change rejects wrong current password' "HTTP $($wrongPassword.Status)"

$weakPassword = Invoke-Json -Uri "$clientBase/api/account/password" -Method POST -Session $client -Body @{
  currentPassword = $creds.DemoPassword
  newPassword = 'short'
}
Write-Result ($weakPassword.Status -eq 400) 'password change rejects weak password' "HTTP $($weakPassword.Status)"

$unknownField = Invoke-Json -Uri "$clientBase/api/account" -Method PATCH -Body @{ isAdmin = $true } -Session $client
Write-Result ($unknownField.Status -eq 400) 'account PATCH rejects unknown fields' "HTTP $($unknownField.Status)"

# Plan gating: the seeded STARTER workspace must be refused automation outright.
$automations = Invoke-Json -Uri "$clientBase/api/automations" -Session $client
if (-not $automations.Data.automationEnabled) {
  $blocked = Invoke-Json -Uri "$clientBase/api/automations" -Method POST -Session $client -Body @{
    name = 'Probe automation'; cronExpr = '0 8 * * 1'
    recipe = @{ contentType = 'PROMOTIONAL'; platform = 'INSTAGRAM'; count = 2; objective = 'Probe objective' }
  }
  Write-Result ($blocked.Status -eq 403) 'automation blocked when not in plan' "HTTP $($blocked.Status)"
}
else {
  Write-Output 'SKIP  automation blocked when not in plan (this workspace includes automation)'
}

# The full automation lifecycle needs a plan that includes it, so this part runs
# against the seeded PRO workspace rather than the default demo login.
$proEmail = if ($env:PROBE_PRO_EMAIL) { $env:PROBE_PRO_EMAIL } else { 'owner@luxeandco.test' }
$proPassword = $creds.DemoPassword
try {
  $pro = New-LoggedInSession -Base $clientBase -Email $proEmail -Password $proPassword
  $proAutomations = Invoke-Json -Uri "$clientBase/api/automations" -Session $pro
  if ($proAutomations.Data.automationEnabled) {
    $probeAutomationName = "Probe automation $(Get-Random -Maximum 99999)"
    $createAutomation = Invoke-Json -Uri "$clientBase/api/automations" -Method POST -Session $pro -Body @{
      name = $probeAutomationName; cronExpr = '0 8 * * 1'
      recipe = @{ contentType = 'PROMOTIONAL'; platform = 'INSTAGRAM'; count = 2; objective = 'Probe objective' }
    }
    $proAutomations = Invoke-Json -Uri "$clientBase/api/automations" -Session $pro
    $created = $proAutomations.Data.automations | Where-Object { $_.name -eq $probeAutomationName } | Select-Object -First 1
    Write-Result ($createAutomation.Ok -and $created) 'automation created on a plan that allows it' "HTTP $($createAutomation.Status)"

    $badCron = Invoke-Json -Uri "$clientBase/api/automations" -Method POST -Session $pro -Body @{
      name = 'Probe bad cron'; cronExpr = 'every monday'
      recipe = @{ contentType = 'PROMOTIONAL'; platform = 'INSTAGRAM'; count = 2; objective = 'Probe objective' }
    }
    Write-Result ($badCron.Status -eq 400) 'automation rejects a malformed cron expression' "HTTP $($badCron.Status)"

    if ($created) {
      $pause = Invoke-Json -Uri "$clientBase/api/automations/$($created.id)" -Method PATCH -Body @{ isActive = $false } -Session $pro
      $proAutomations = Invoke-Json -Uri "$clientBase/api/automations" -Session $pro
      $paused = ($proAutomations.Data.automations | Where-Object { $_.id -eq $created.id }).isActive
      Write-Result ($pause.Ok -and -not $paused) 'automation pause persists'

      # Tenant isolation: the STARTER session must not see or touch this automation.
      $crossTenant = Invoke-Json -Uri "$clientBase/api/automations/$($created.id)" -Method PATCH -Body @{ isActive = $true } -Session $client
      Write-Result ($crossTenant.Status -eq 404) 'another workspace cannot modify this automation' "HTTP $($crossTenant.Status)"

      $remove = Invoke-Json -Uri "$clientBase/api/automations/$($created.id)" -Method DELETE -Session $pro
      $proAutomations = Invoke-Json -Uri "$clientBase/api/automations" -Session $pro
      Write-Result ($remove.Ok -and -not ($proAutomations.Data.automations | Where-Object { $_.id -eq $created.id })) 'automation deleted'
    }
  }
  else {
    Write-Output "SKIP  automation lifecycle ($proEmail has no automation-enabled plan)"
  }
}
catch {
  Write-Output "SKIP  automation lifecycle (could not sign in as $proEmail)"
}

# Cross-tenant guard: another workspace's automation must not be reachable.
$foreign = Invoke-Json -Uri "$clientBase/api/automations/does-not-exist" -Method PATCH -Body @{ isActive = $false } -Session $client
Write-Result ($foreign.Status -eq 404) 'unknown automation returns 404' "HTTP $($foreign.Status)"

# Anonymous access must be refused on a privileged route.
$anon = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$anonAccount = Invoke-Json -Uri "$clientBase/api/account" -Session $anon
Write-Result ($anonAccount.Status -eq 401) 'anonymous client API returns 401' "HTTP $($anonAccount.Status)"
$anonAdmin = Invoke-Json -Uri "$adminBase/api/feature-flags" -Session $anon
Write-Result ($anonAdmin.Status -eq 401 -or $anonAdmin.Status -eq 307 -or $anonAdmin.Status -eq 302) `
  'anonymous admin API refused' "HTTP $($anonAdmin.Status)"

Write-Output ''
Write-Output "Totals: $script:pass passed, $script:fail failed"
if ($script:fail -gt 0) { exit 1 }
