# Shared credential lookup for the verification scripts.
#
#   . "$PSScriptRoot\seed-credentials.ps1"
#   $creds = Get-SeedCredentials
#   $creds.DemoEmail / $creds.DemoPassword / $creds.AdminEmail / $creds.AdminPassword
#
# Values come from the environment first, then from the repository root `.env`.
# There are deliberately no hardcoded password fallbacks: a literal here drifts
# the moment the seed password changes, and the failure mode is a confusing
# "could not sign in" rather than a clear "credential not found".

function Get-SeedCredentials {
    param([string]$RepoRoot = (Join-Path $PSScriptRoot ".."))

    $envFile = Join-Path $RepoRoot ".env"
    $fromFile = @{}

    if (Test-Path $envFile) {
        foreach ($line in Get-Content $envFile) {
            if ($line -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$') {
                $fromFile[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
            }
        }
    }

    function Resolve-Value([string]$key, [string]$fallback) {
        $fromEnv = [Environment]::GetEnvironmentVariable($key)
        if ($fromEnv) { return $fromEnv }
        if ($fromFile[$key]) { return $fromFile[$key] }
        return $fallback
    }

    return [pscustomobject]@{
        AdminEmail    = Resolve-Value "SEED_ADMIN_EMAIL"    "admin@socialapp.app"
        AdminPassword = Resolve-Value "SEED_ADMIN_PASSWORD" ""
        DemoEmail     = Resolve-Value "SEED_DEMO_EMAIL"     "owner@bellavista.test"
        DemoPassword  = Resolve-Value "SEED_DEMO_PASSWORD"  ""
    }
}

function Assert-SeedCredentials {
    param([Parameter(Mandatory)]$Credentials, [string[]]$Require = @("DemoPassword"))

    foreach ($field in $Require) {
        if (-not $Credentials.$field) {
            Write-Output "FAIL  $field is not set. Add it to .env or export it, then re-run."
            exit 1
        }
    }
}
