# One-off rename of the product and package scope: Atelier -> SocialApp.
#
#   powershell -NoProfile -File scripts/rename-app.ps1 [-WhatIf]
#
# Covers visible strings, the npm workspace scope, CSS keyframes, global
# singletons, storage keys, cookie names, and container names. It does NOT rename
# the repository folder — that is a filesystem path, not the application name, and
# changing it breaks the cwd of anything already running.
#
# Run `npm install` afterwards so the workspace symlinks follow the new scope,
# then `scripts/rename-app-data.mts` to migrate values already stored in the
# database.
param([switch]$WhatIf)

$ErrorActionPreference = "Stop"

# Ordered longest-first so a broader pattern cannot eat a narrower one.
$replacements = [ordered]@{
  "@atelier/"           = "@socialapp/"
  "atelier_admin_session" = "socialapp_admin_session"
  "atelier_session"     = "socialapp_session"
  "__atelier_prisma"    = "__socialapp_prisma"
  "__atelier_redis"     = "__socialapp_redis"
  "atelier_pgdata"      = "socialapp_pgdata"
  "atelier_redisdata"   = "socialapp_redisdata"
  "atelier-postgres"    = "socialapp-postgres"
  "atelier-redis"       = "socialapp-redis"
  "atelier-infra"       = "socialapp-infra"
  "atelier-fade-up"     = "socialapp-fade-up"
  "atelier-float"       = "socialapp-float"
  "atelier-pulse-ring"  = "socialapp-pulse-ring"
  "atelier-sweep"       = "socialapp-sweep"
  "atelier-marquee"     = "socialapp-marquee"
  "atelier-draw"        = "socialapp-draw"
  "atelier.sidebar"     = "socialapp.sidebar"
  "atelier.admin.sidebar" = "socialapp.admin.sidebar"
  "atelier.app"         = "socialapp.app"
  "atelier-monorepo"    = "socialapp-monorepo"
  "Atelier"             = "SocialApp"
}

$extensions = @("*.ts", "*.tsx", "*.json", "*.md", "*.css", "*.js", "*.mts", "*.ps1", "*.yml", "*.yaml", "*.prisma", "*.example")

$files = Get-ChildItem -Recurse -File -Include $extensions |
  Where-Object { $_.FullName -notmatch "\\(node_modules|\.next|\.git|playwright-report|test-results)\\" } |
  Where-Object { $_.Name -ne "rename-app.ps1" }

$changedCount = 0
$totalReplacements = 0

foreach ($file in $files) {
  $original = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8
  if ($null -eq $original) { continue }

  $updated = $original
  $fileReplacements = 0

  foreach ($pair in $replacements.GetEnumerator()) {
    $before = $updated
    $updated = $updated.Replace($pair.Key, $pair.Value)
    if ($before -ne $updated) {
      # Count how many instances changed for the summary.
      $fileReplacements += ([regex]::Matches($before, [regex]::Escape($pair.Key))).Count
    }
  }

  if ($updated -ne $original) {
    $changedCount++
    $totalReplacements += $fileReplacements
    $relative = $file.FullName.Replace((Get-Location).Path + "\", "")
    Write-Output ("{0,4} x  {1}" -f $fileReplacements, $relative)
    if (-not $WhatIf) {
      # No BOM: a BOM in .ts/.json breaks some toolchains.
      $withoutBom = New-Object System.Text.UTF8Encoding($false)
      [System.IO.File]::WriteAllText($file.FullName, $updated, $withoutBom)
    }
  }
}

Write-Output ""
Write-Output "$changedCount file(s), $totalReplacements replacement(s)$(if ($WhatIf) { ' — dry run, nothing written' })"
if (-not $WhatIf) {
  Write-Output ""
  Write-Output "Next:"
  Write-Output "  1. npm install                     # relink @socialapp/* workspaces"
  Write-Output "  2. npx tsx --env-file-if-exists=.env scripts/rename-app-data.mts"
  Write-Output "  3. npm run typecheck ; npm run lint"
  Write-Output "  4. Restart dev:web, dev:admin, worker (cookie names changed -> sign in again)"
}
