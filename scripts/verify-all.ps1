# Verifies every surface of both applications end to end.
#
#   npm run verify
#
# Signs in as a real seeded client and a real seeded super admin, then exercises
# every page and API route, asserting the expected status - and, where it
# matters, the expected response content. Exits non-zero if any check fails.
#
# Notes for Windows PowerShell 5.1:
#   * -SkipHttpErrorCheck does not exist, so non-2xx is read from the thrown
#     WebException instead.
#   * -SessionVariable creates the variable in the *local* scope of the function
#     that invokes Invoke-WebRequest, so it is unreadable by the caller. Sessions
#     are therefore created explicitly with New-Session and passed in.
#   * Invoke-WebRequest's progress stream floods a redirected transcript, so it
#     is silenced.
#   * Protected pages are requested with -MaximumRedirection 0 so a redirect to
#     /login surfaces as 302/307 instead of silently following through to 200.

#   * These scripts MUST stay ASCII-only. PowerShell 5.1 reads a BOM-less UTF-8
#     file as ANSI, so a UTF-8 em dash (bytes E2 80 94) decodes to three chars
#     whose last one (byte 94) is a right-double-quote that PowerShell accepts
#     as a string delimiter. The surrounding string then terminates
#     early and the parser silently swallows the following lines until quotes
#     rebalance. This is not hypothetical: it once ate 38 client checks plus the
#     admin sign-in, which then surfaced as 60 bogus 401/307 "auth failures".
#     The guard below makes that regression loud instead of silent.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$WEB = "http://localhost:3000"
$ADMIN = "http://localhost:4000"

$selfBytes = [System.IO.File]::ReadAllBytes($PSCommandPath)
$nonAsciiCount = @($selfBytes | Where-Object { $_ -gt 127 }).Count
if ($nonAsciiCount -gt 0) {
    Write-Host "FAIL  $([System.IO.Path]::GetFileName($PSCommandPath)) contains $nonAsciiCount non-ASCII byte(s)." -ForegroundColor Red
    Write-Host "      PowerShell 5.1 can silently skip whole blocks of this file. Replace them with ASCII and re-run." -ForegroundColor Red
    exit 1
}

$results = [System.Collections.Generic.List[object]]::new()

function New-Session {
    # An explicit session object. Passing this with -WebSession lets
    # Invoke-WebRequest populate its cookie container in the caller's scope.
    return New-Object Microsoft.PowerShell.Commands.WebRequestSession
}

function Invoke-Probe {
    param(
        [string]$Url,
        [string]$Method = "GET",
        $Body = $null,
        $Session = $null,
        [switch]$NoRedirect
    )
    $params = @{ Uri = $Url; Method = $Method; UseBasicParsing = $true; TimeoutSec = 180 }
    if ($Session) { $params.WebSession = $Session }
    if ($NoRedirect) { $params.MaximumRedirection = 0 }
    if ($null -ne $Body) {
        $params.Body = ($Body | ConvertTo-Json -Depth 8 -Compress)
        $params.ContentType = "application/json"
    }

    try {
        $response = Invoke-WebRequest @params
        $location = ""
        try { $location = [string]$response.Headers["Location"] } catch { $location = "" }
        return @{ Status = [int]$response.StatusCode; Content = [string]$response.Content; Location = $location }
    } catch {
        $status = -1
        $location = ""
        if ($_.Exception.Response) {
            try { $status = [int]$_.Exception.Response.StatusCode } catch { $status = -1 }
            # With -MaximumRedirection 0 a 3xx throws, so the redirect target is
            # only reachable through the exception's response headers.
            try { $location = [string]$_.Exception.Response.Headers["Location"] } catch { $location = "" }
        }
        return @{ Status = $status; Content = ""; Location = $location }
    }
}

function Check {
    param(
        [string]$Surface,
        [string]$Name,
        [string]$Url,
        [string]$Method = "GET",
        $Body = $null,
        [int[]]$Expect = @(200),
        $Session = $null,
        [string]$MustContain = $null,
        [string]$MustRedirectTo = $null,
        [switch]$NoRedirect
    )
    $probe = Invoke-Probe -Url $Url -Method $Method -Body $Body -Session $Session -NoRedirect:$NoRedirect
    $ok = $Expect -contains $probe.Status
    $note = ""
    if (-not $ok) { $note = "got $($probe.Status)" }
    if ($ok -and $MustContain) {
        if ($probe.Content -notmatch [regex]::Escape($MustContain)) {
            $ok = $false
            $note = "missing '$MustContain'"
        }
    }
    if ($ok -and $MustRedirectTo) {
        if ($probe.Location -ne $MustRedirectTo) {
            $ok = $false
            $note = "redirected to '$($probe.Location)' not '$MustRedirectTo'"
        }
    }
    Add-Result -Surface $Surface -Name $Name -Status $probe.Status -Expect ($Expect -join "/") -Ok $ok -Note $note
}

function Add-Result {
    param(
        [string]$Surface,
        [string]$Name,
        [int]$Status,
        [string]$Expect,
        [bool]$Ok,
        [string]$Note = ""
    )
    $result = if ($Ok) { "PASS" } else { "FAIL" }
    $results.Add([pscustomobject]@{
        Surface = $Surface; Check = $Name; Status = $Status
        Expect = $Expect; Result = $result; Note = $Note
    })
    # Streamed immediately so a long run shows progress, and so a check that
    # never completes is obvious from where the output stops.
    Write-Output ("{0}  {1,-9} {2,-46} {3,4}  expect {4}  {5}" -f $result, $Surface, $Name, $Status, $Expect, $Note).TrimEnd()
}

Write-Host "`n=== Reading seeded credentials from .env ===" -ForegroundColor Cyan
$envMap = @{}
foreach ($line in Get-Content ".env") {
    if ($line -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$') {
        $envMap[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
    }
}
$clientEmail = $envMap["SEED_DEMO_EMAIL"]
$clientPassword = $envMap["SEED_DEMO_PASSWORD"]
$adminEmail = $envMap["SEED_ADMIN_EMAIL"]
$adminPassword = $envMap["SEED_ADMIN_PASSWORD"]
Write-Host "  client = $clientEmail"
Write-Host "  admin  = $adminEmail"

# ---------------------------------------------------------------- public ----
Write-Host "`n=== Public site (17 required sections) ===" -ForegroundColor Cyan
Check "public" "landing" "$WEB/" -MustContain "Workspace"
Check "public" "landing: product overview" "$WEB/" -MustContain 'id="overview"'
Check "public" "landing: features" "$WEB/" -MustContain 'id="features"'
Check "public" "landing: how it works" "$WEB/" -MustContain 'id="how-it-works"'
Check "public" "landing: ai capabilities" "$WEB/" -MustContain 'id="ai-capabilities"'
Check "public" "landing: content workflow" "$WEB/" -MustContain 'id="content-workflow"'
Check "public" "landing: integrations" "$WEB/" -MustContain 'id="integrations"'
Check "public" "landing: pricing" "$WEB/" -MustContain 'id="pricing"'
Check "public" "landing: testimonials" "$WEB/" -MustContain 'id="testimonials"'
Check "public" "landing: faq" "$WEB/" -MustContain 'id="faq"'
Check "public" "landing: about" "$WEB/" -MustContain 'id="about"'
Check "public" "landing: contact" "$WEB/" -MustContain 'id="contact"'
Check "public" "landing: book demo" "$WEB/" -MustContain 'id="book-demo"'
Check "public" "landing: quick links" "$WEB/" -MustContain 'aria-label="Quick links"'
Check "public" "login page" "$WEB/login"
Check "public" "signup page" "$WEB/signup"
Check "public" "forgot password page" "$WEB/forgot-password"
Check "public" "reset password page" "$WEB/reset-password"
Check "public" "robots.txt" "$WEB/robots.txt" -MustContain "Sitemap:"
Check "public" "sitemap.xml" "$WEB/sitemap.xml" -MustContain "<urlset"
Check "public" "web health" "$WEB/api/health" -MustContain '"status":"ok"'
Check "public" "contact accepts valid" "$WEB/api/contact" "POST" @{ type = "CONTACT"; name = "Verify Script"; email = "verify.contact@example.com"; message = "Automated verification submission." } @(201)
Check "public" "demo accepts valid" "$WEB/api/contact" "POST" @{ type = "DEMO"; name = "Verify Script"; email = "verify.demo@example.com"; website = "https://example.com" } @(201)
Check "public" "contact rejects invalid" "$WEB/api/contact" "POST" @{ type = "CONTACT"; name = "A"; email = "bad"; message = "x" } @(400)

# ------------------------------------------------- unauthenticated guards ----
Write-Host "`n=== Authorization guards ===" -ForegroundColor Cyan
Check "guard" "posts requires auth" "$WEB/api/posts" "GET" $null @(401)
Check "guard" "overview requires auth" "$WEB/api/workspace/overview" "GET" $null @(401)
Check "guard" "audit requires auth" "$WEB/api/audit" "GET" $null @(401)
Check "guard" "billing summary requires auth" "$WEB/api/billing/summary" "GET" $null @(401)
Check "guard" "account requires auth" "$WEB/api/account" "GET" $null @(401)
Check "guard" "password change requires auth" "$WEB/api/account/password" "POST" @{ currentPassword = "x"; newPassword = "Abcdefgh1234!" } @(401)
Check "guard" "brand requires auth" "$WEB/api/brand" "GET" $null @(401)
Check "guard" "social accounts requires auth" "$WEB/api/social/accounts" "GET" $null @(401)
Check "guard" "analytics summary requires auth" "$WEB/api/analytics/summary" "GET" $null @(401)
Check "guard" "automations requires auth" "$WEB/api/automations" "GET" $null @(401)
Check "guard" "generate requires auth" "$WEB/api/ai/generate" "POST" @{ contentType = "PROMOTIONAL"; platform = "INSTAGRAM"; objective = "Test objective" } @(401)
Check "guard" "image generate requires auth" "$WEB/api/ai/images/generate" "POST" @{ template = "product"; ratio = "1:1"; prompt = "A ceramic cup on stone" } @(401)
Check "guard" "bulk action requires auth" "$WEB/api/posts/bulk" "POST" @{ action = "APPROVE"; postIds = @("x") } @(401)
Check "guard" "dashboard redirects anonymous" "$WEB/dashboard" "GET" $null @(302, 307) $null $null -NoRedirect
Check "guard" "calendar redirects anonymous" "$WEB/dashboard/calendar" "GET" $null @(302, 307) $null $null -NoRedirect
Check "guard" "settings redirects anonymous" "$WEB/dashboard/settings" "GET" $null @(302, 307) $null $null -NoRedirect
Check "guard" "legacy webhook retired" "$WEB/api/billing/webhook" "POST" @{} @(410)
Check "guard" "stripe webhook fails closed" "$WEB/api/webhooks/stripe" "POST" @{} @(400, 503)
foreach ($endpoint in "providers", "plans", "users", "integrations", "usage", "audit", "theme",
                      "feature-flags", "system-settings", "security", "admins", "jobs",
                      "analytics", "content", "credits", "prompts", "templates",
                      "routing", "health-report", "contact-requests", "testimonials") {
    Check "guard" "admin $endpoint requires auth" "$ADMIN/api/$endpoint" "GET" $null @(401)
}
Check "guard" "admin panel redirects anonymous" "$ADMIN/dashboard" "GET" $null @(302, 307) $null $null -NoRedirect
Check "guard" "admin health is public" "$ADMIN/api/health" -MustContain '"status":"ok"'

# ------------------------------------------------------ client signed in ----
Write-Host "`n=== Client app (authenticated) ===" -ForegroundColor Cyan
$cs = New-Session
$clientLogin = Invoke-Probe -Url "$WEB/api/auth/login" -Method "POST" `
    -Body @{ email = $clientEmail; password = $clientPassword } -Session $cs
Add-Result -Surface "client" -Name "login" -Status $clientLogin.Status -Expect "200" -Ok ($clientLogin.Status -eq 200)
# A missing session cookie must be a recorded FAIL, not a console note: without
# it every dependent check below reports 401/307 and the real cause (no session)
# is buried under dozens of misleading "auth" failures.
$clientCookieOk = ($null -ne $cs) -and ($cs.Cookies.Count -gt 0)
$clientCookieNote = ""
if (-not $clientCookieOk) { $clientCookieNote = "no session cookie - dependent checks are meaningless" }
Add-Result -Surface "client" -Name "login sets a session cookie" -Status $clientLogin.Status `
    -Expect "cookie" -Ok $clientCookieOk -Note $clientCookieNote

Check "client" "session identifies user" "$WEB/api/auth/me" "GET" $null @(200) $cs -MustContain $clientEmail

# Every nav destination in the ten-group IA must resolve to a real screen.
Check "client" "home: overview" "$WEB/dashboard" "GET" $null @(200) $cs -MustContain "Workspace overview" -NoRedirect
Check "client" "home: getting started" "$WEB/dashboard/getting-started" "GET" $null @(200) $cs -MustContain "Getting started" -NoRedirect
Check "client" "home: recent activity" "$WEB/dashboard/activity" "GET" $null @(200) $cs -MustContain "Recent activity" -NoRedirect
Check "client" "create: hub" "$WEB/dashboard/create" "GET" $null @(200) $cs -MustContain "Instantly create" -NoRedirect
Check "client" "create: copy module" "$WEB/dashboard/content/create" "GET" $null @(200) $cs -MustContain "Create social copy" -NoRedirect
Check "client" "create: visual module" "$WEB/dashboard/content/creative" "GET" $null @(200) $cs -MustContain "Creative studio" -NoRedirect
Check "client" "create: video module" "$WEB/dashboard/create/video" "GET" $null @(200) $cs -MustContain "Reels and video" -NoRedirect
Check "client" "create: structured module" "$WEB/dashboard/create/structured" "GET" $null @(200) $cs -MustContain "Structured content" -NoRedirect
Check "client" "content: library" "$WEB/dashboard/content" "GET" $null @(200) $cs -MustContain "All content" -NoRedirect
Check "client" "content: status filter" "$WEB/dashboard/content?status=REVIEW" "GET" $null @(200) $cs -NoRedirect
Check "client" "calendar" "$WEB/dashboard/calendar" "GET" $null @(200) $cs -MustContain "Content calendar" -NoRedirect
Check "client" "automation" "$WEB/dashboard/automation" "GET" $null @(200) $cs -MustContain "Scheduled content" -NoRedirect
Check "client" "brand brain" "$WEB/dashboard/brand" "GET" $null @(200) $cs -MustContain "Brand Brain" -NoRedirect
Check "client" "social accounts" "$WEB/dashboard/social" "GET" $null @(200) $cs -MustContain "Connections" -NoRedirect
Check "client" "analytics" "$WEB/dashboard/analytics" "GET" $null @(200) $cs -MustContain "Analytics" -NoRedirect
Check "client" "billing" "$WEB/dashboard/billing" "GET" $null @(200) $cs -MustContain "Plan and usage" -NoRedirect
Check "client" "settings" "$WEB/dashboard/settings" "GET" $null @(200) $cs -MustContain "Account and workspace" -NoRedirect
# Billing moved to its own top-level nav group. The legacy URL deliberately
# redirects, so assert the redirect target rather than a 200: expecting 200 here
# would only pass if the old bookmark silently stopped forwarding.
Check "client" "legacy billing url redirects to new home" "$WEB/dashboard/settings/billing" "GET" $null @(307, 308, 302) $cs `
    -MustRedirectTo "/dashboard/billing" -NoRedirect
Check "client" "onboarding" "$WEB/onboarding" "GET" $null @(200) $cs -NoRedirect

Check "client" "workspace overview api" "$WEB/api/workspace/overview" "GET" $null @(200) $cs -MustContain '"creditBalance"'
Check "client" "posts api returns brand" "$WEB/api/posts" "GET" $null @(200) $cs -MustContain '"brand"'
Check "client" "posts api returns counts" "$WEB/api/posts" "GET" $null @(200) $cs -MustContain '"counts"'
Check "client" "audit api" "$WEB/api/audit" "GET" $null @(200) $cs -MustContain '"entries"'
Check "client" "billing summary api" "$WEB/api/billing/summary" "GET" $null @(200) $cs -MustContain '"subscription"'
Check "client" "billing summary lists plans" "$WEB/api/billing/summary" "GET" $null @(200) $cs -MustContain '"plans"'
Check "client" "account api" "$WEB/api/account" "GET" $null @(200) $cs -MustContain '"workspace"'
Check "client" "brand api" "$WEB/api/brand" "GET" $null @(200) $cs -MustContain '"brand"'
Check "client" "social accounts api" "$WEB/api/social/accounts" "GET" $null @(200) $cs -MustContain '"platforms"'
Check "client" "analytics summary api" "$WEB/api/analytics/summary" "GET" $null @(200) $cs
Check "client" "automations api" "$WEB/api/automations" "GET" $null @(200) $cs -MustContain '"automations"'
Check "client" "theme api" "$WEB/api/theme" "GET" $null @(200) $cs
Check "client" "queues generation job" "$WEB/api/ai/generate" "POST" `
    @{ contentType = "PROMOTIONAL"; platform = "INSTAGRAM"; objective = "Announce a new seasonal dish" } @(202) $cs -MustContain '"jobId"'
Check "client" "queues image job" "$WEB/api/ai/images/generate" "POST" `
    @{ template = "product"; ratio = "1:1"; prompt = "A ceramic cup on pale stone in soft light" } @(202) $cs -MustContain '"jobId"'
Check "client" "rejects caller-supplied tenant" "$WEB/api/ai/generate" "POST" `
    @{ contentType = "PROMOTIONAL"; platform = "INSTAGRAM"; objective = "Test"; workspaceId = "forged" } @(400) $cs
Check "client" "account rejects unknown field" "$WEB/api/account" "PATCH" @{ isAdmin = $true } @(400) $cs
Check "client" "password change needs current password" "$WEB/api/account/password" "POST" `
    @{ currentPassword = "not-the-password"; newPassword = "Verify!Password2026" } @(400) $cs
Check "client" "bulk action scoped to workspace" "$WEB/api/posts/bulk" "POST" `
    @{ action = "APPROVE"; postIds = @("nonexistent-post-id") } @(200) $cs -MustContain '"notFound":1'

# ------------------------------------------------------- admin signed in ----
Write-Host "`n=== Admin app (authenticated) ===" -ForegroundColor Cyan
$as = New-Session
$adminLogin = Invoke-Probe -Url "$ADMIN/api/auth/login" -Method "POST" `
    -Body @{ email = $adminEmail; password = $adminPassword } -Session $as
Add-Result -Surface "admin" -Name "login" -Status $adminLogin.Status -Expect "200" -Ok ($adminLogin.Status -eq 200)
$adminCookieOk = ($null -ne $as) -and ($as.Cookies.Count -gt 0)
$adminCookieNote = ""
if (-not $adminCookieOk) { $adminCookieNote = "no session cookie - dependent checks are meaningless" }
Add-Result -Surface "admin" -Name "login sets a session cookie" -Status $adminLogin.Status `
    -Expect "cookie" -Ok $adminCookieOk -Note $adminCookieNote

Check "admin" "session identifies admin" "$ADMIN/api/auth/me" "GET" $null @(200) $as -MustContain "SUPER_ADMIN"

# Operations
Check "admin" "overview page" "$ADMIN/dashboard" "GET" $null @(200) $as -MustContain "Overview" -NoRedirect
Check "admin" "users page" "$ADMIN/users" "GET" $null @(200) $as -MustContain "Users and workspaces" -NoRedirect
Check "admin" "content page" "$ADMIN/content" "GET" $null @(200) $as -MustContain "Content oversight" -NoRedirect
Check "admin" "jobs page" "$ADMIN/jobs" "GET" $null @(200) $as -MustContain "Background jobs" -NoRedirect
Check "admin" "analytics page" "$ADMIN/analytics" "GET" $null @(200) $as -MustContain "Platform analytics" -NoRedirect
Check "admin" "audit page" "$ADMIN/audit" "GET" $null @(200) $as -MustContain "Audit log" -NoRedirect
# AI platform
Check "admin" "providers page" "$ADMIN/providers" "GET" $null @(200) $as -MustContain "AI providers" -NoRedirect
Check "admin" "routing page" "$ADMIN/routing" "GET" $null @(200) $as -MustContain "AI routing" -NoRedirect
Check "admin" "prompts page" "$ADMIN/prompts" "GET" $null @(200) $as -MustContain "Prompt management" -NoRedirect
Check "admin" "templates page" "$ADMIN/templates" "GET" $null @(200) $as -MustContain "Content templates" -NoRedirect
Check "admin" "health page" "$ADMIN/health" "GET" $null @(200) $as -MustContain "System health" -NoRedirect
Check "admin" "integrations page" "$ADMIN/integrations" "GET" $null @(200) $as -MustContain "API management" -NoRedirect
# Commercial
Check "admin" "plans page" "$ADMIN/plans" "GET" $null @(200) $as -MustContain "Plans and billing" -NoRedirect
Check "admin" "usage page" "$ADMIN/usage" "GET" $null @(200) $as -MustContain "Usage and cost" -NoRedirect
Check "admin" "credits page" "$ADMIN/credits" "GET" $null @(200) $as -MustContain "Credits" -NoRedirect
# Growth
Check "admin" "contact requests page" "$ADMIN/contact-requests" "GET" $null @(200) $as -MustContain "Contact and demo requests" -NoRedirect
Check "admin" "testimonials page" "$ADMIN/testimonials" "GET" $null @(200) $as -MustContain "Testimonials" -NoRedirect
# Platform
Check "admin" "design page" "$ADMIN/design" "GET" $null @(200) $as -MustContain "Design and branding" -NoRedirect
Check "admin" "feature flags page" "$ADMIN/feature-flags" "GET" $null @(200) $as -MustContain "Feature flags" -NoRedirect
Check "admin" "system configuration page" "$ADMIN/system" "GET" $null @(200) $as -MustContain "System configuration" -NoRedirect
Check "admin" "security page" "$ADMIN/security" "GET" $null @(200) $as -MustContain "Security settings" -NoRedirect
Check "admin" "administrators page" "$ADMIN/admins" "GET" $null @(200) $as -MustContain "Administrators" -NoRedirect

Check "admin" "providers api" "$ADMIN/api/providers" "GET" $null @(200) $as -MustContain '"providers"'
Check "admin" "plans api" "$ADMIN/api/plans" "GET" $null @(200) $as -MustContain '"plans"'
Check "admin" "users api" "$ADMIN/api/users" "GET" $null @(200) $as -MustContain '"users"'
Check "admin" "integrations api" "$ADMIN/api/integrations" "GET" $null @(200) $as -MustContain '"integrations"'
Check "admin" "usage api" "$ADMIN/api/usage?days=30" "GET" $null @(200) $as -MustContain '"byProvider"'
Check "admin" "audit api records actions" "$ADMIN/api/audit" "GET" $null @(200) $as -MustContain "ADMIN_LOGIN"
Check "admin" "theme api" "$ADMIN/api/theme" "GET" $null @(200) $as -MustContain '"colorPrimary"'
Check "admin" "content api" "$ADMIN/api/content" "GET" $null @(200) $as -MustContain '"byStatus"'
Check "admin" "jobs api" "$ADMIN/api/jobs" "GET" $null @(200) $as -MustContain '"workerSignal"'
Check "admin" "analytics api" "$ADMIN/api/analytics?days=30" "GET" $null @(200) $as -MustContain '"postsByStatus"'
Check "admin" "credits api" "$ADMIN/api/credits" "GET" $null @(200) $as -MustContain '"workspaces"'
Check "admin" "prompts api" "$ADMIN/api/prompts" "GET" $null @(200) $as -MustContain '"templates"'
Check "admin" "templates api" "$ADMIN/api/templates" "GET" $null @(200) $as -MustContain '"categories"'
Check "admin" "routing api" "$ADMIN/api/routing" "GET" $null @(200) $as -MustContain '"operations"'
Check "admin" "health report probes dependencies" "$ADMIN/api/health-report" "GET" $null @(200) $as -MustContain "PostgreSQL"
Check "admin" "security posture api" "$ADMIN/api/security" "GET" $null @(200) $as -MustContain '"posture"'
Check "admin" "feature flags api" "$ADMIN/api/feature-flags" "GET" $null @(200) $as -MustContain '"flags"'
Check "admin" "system settings api" "$ADMIN/api/system-settings" "GET" $null @(200) $as -MustContain '"settings"'
Check "admin" "administrators api" "$ADMIN/api/admins" "GET" $null @(200) $as -MustContain '"superAdminCount"'
Check "admin" "contact requests api" "$ADMIN/api/contact-requests" "GET" $null @(200) $as -MustContain '"requests"'
Check "admin" "testimonials api" "$ADMIN/api/testimonials" "GET" $null @(200) $as -MustContain '"testimonials"'

# Input validation and guards on privileged writes.
Check "admin" "usage rejects bad range" "$ADMIN/api/usage?days=abc" "GET" $null @(400) $as
Check "admin" "provider patch 404s unknown" "$ADMIN/api/providers/nonexistent" "PATCH" @{ isActive = $true } @(404) $as
Check "admin" "provider patch blocks mass-assign" "$ADMIN/api/providers/nonexistent" "PATCH" @{ name = "Hacked" } @(400) $as
Check "admin" "force reset stays disabled" "$ADMIN/api/users/nonexistent/force-reset" "POST" @{} @(501, 404) $as
Check "admin" "unknown flag rejected" "$ADMIN/api/feature-flags" "PATCH" @{ key = "does.not.exist"; isEnabled = $true } @(404) $as
Check "admin" "unknown setting rejected" "$ADMIN/api/system-settings" "PATCH" @{ key = "does.not.exist"; value = "x" } @(404) $as
Check "admin" "setting type is validated" "$ADMIN/api/system-settings" "PATCH" @{ key = "operations.job_max_attempts"; value = "abc" } @(400) $as
Check "admin" "unknown job rejected" "$ADMIN/api/jobs" "POST" @{ id = "nonexistent" } @(404) $as
Check "admin" "credit grant needs real workspace" "$ADMIN/api/credits" "POST" @{ workspaceId = "nonexistent"; amount = 10; reason = "verify" } @(404) $as
Check "admin" "credit grant rejects zero" "$ADMIN/api/credits" "POST" @{ workspaceId = "nonexistent"; amount = 0; reason = "verify" } @(400) $as
Check "admin" "routing rejects unknown provider" "$ADMIN/api/routing" "PUT" @{ planId = "nonexistent"; operation = "TEXT_GENERATION"; primaryId = "nonexistent" } @(400) $as
Check "admin" "prompt key format enforced" "$ADMIN/api/prompts" "POST" @{ key = "Bad Key!"; body = "This body is long enough."; temperature = 0.7; maxTokens = 500 } @(400) $as
Check "admin" "template needs a prompt body" "$ADMIN/api/templates" "POST" @{ category = "X"; name = "Y"; contentType = "PROMOTIONAL"; promptBody = "short" } @(400) $as
Check "admin" "testimonial quote has a floor" "$ADMIN/api/testimonials" "POST" @{ authorName = "Verify"; quote = "too short" } @(400) $as
Check "admin" "unknown administrator rejected" "$ADMIN/api/admins" "PATCH" @{ id = "nonexistent"; isDisabled = $true } @(404) $as
Check "admin" "unknown contact request rejected" "$ADMIN/api/contact-requests" "PATCH" @{ id = "nonexistent"; status = "CLOSED" } @(404) $as

# ------------------------------------------------- cross-surface boundary ----
Write-Host "`n=== Cross-surface boundary ===" -ForegroundColor Cyan
Check "boundary" "client session rejected by admin api" "$ADMIN/api/providers" "GET" $null @(401, 403) $cs
Check "boundary" "client session rejected by flag api" "$ADMIN/api/feature-flags" "GET" $null @(401, 403) $cs
Check "boundary" "admin session rejected by client api" "$WEB/api/posts" "GET" $null @(401) $as
Check "boundary" "admin session rejected by account api" "$WEB/api/account" "GET" $null @(401) $as

# ----------------------------------------------------------------- report ----
Write-Host "`n=== Results ===" -ForegroundColor Cyan
$failed = @($results | Where-Object { $_.Result -eq "FAIL" })
$passCount = @($results | Where-Object { $_.Result -eq "PASS" }).Count
$colour = if ($failed.Count) { "Red" } else { "Green" }
Write-Host "PASS: $passCount   FAIL: $($failed.Count)   TOTAL: $($results.Count)" -ForegroundColor $colour

if ($failed.Count) {
    Write-Host "`nFailures:" -ForegroundColor Red
    foreach ($failure in $failed) {
        Write-Output ("  {0,-9} {1,-46} got {2}  expected {3}  {4}" -f
            $failure.Surface, $failure.Check, $failure.Status, $failure.Expect, $failure.Note).TrimEnd()
    }
    exit 1
}
Write-Host "`nAll checks passed." -ForegroundColor Green
