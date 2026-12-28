# Queues one caption job and one image job as a real signed-in client, then
# reports how each job actually resolved: final status, attempt count, the stored
# error, and whether any content was persisted.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
# Seeded credentials come from .env (see scripts/seed-credentials.ps1).
. "$PSScriptRoot\seed-credentials.ps1"
$creds = Get-SeedCredentials
Assert-SeedCredentials -Credentials $creds -Require @('DemoPassword')

$base = 'http://localhost:3000'
$email = $creds.DemoEmail
$password = $creds.DemoPassword

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

function Invoke-Json {
  param([string]$Path, [string]$Method = 'GET', $Body = $null)
  $params = @{
    Uri = "$base$Path"; Method = $Method; WebSession = $session
    UseBasicParsing = $true; TimeoutSec = 180
  }
  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Depth 6)
    $params.ContentType = 'application/json'
  }
  try {
    $response = Invoke-WebRequest @params
    return @{ Status = [int]$response.StatusCode; Data = ($response.Content | ConvertFrom-Json) }
  }
  catch {
    $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode.value__ } else { 0 }
    return @{ Status = $status; Data = $null }
  }
}

$login = Invoke-Json -Path '/api/auth/login' -Method POST -Body @{ email = $email; password = $password }
if ($login.Status -ne 200) { Write-Output "FAIL login ($($login.Status))"; exit 1 }
Write-Output "Signed in as $email"

Write-Output ''
Write-Output '=== Provider readiness as the app reports it ==='
$readiness = Invoke-Json -Path '/api/ai/readiness'
foreach ($entry in $readiness.Data.readiness) {
  $state = if ($entry.ready) { 'READY    ' } else { 'NOT READY' }
  Write-Output "$state $($entry.label)"
  if (-not $entry.ready) { Write-Output "          $($entry.reason)" }
}

function Watch-Job {
  param([string]$Label, [string]$JobId)
  Write-Output ''
  Write-Output "=== $Label ($JobId) ==="
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 2
    $poll = Invoke-Json -Path "/api/ai/jobs/$JobId"
    if ($poll.Status -ne 200) { Write-Output "  poll failed HTTP $($poll.Status)"; return }
    $job = $poll.Data.job
    if ($job.status -eq 'SUCCESS' -or $job.status -eq 'FAILED' -or $job.status -eq 'DEAD_LETTER') {
      Write-Output "  final status : $($job.status)"
      Write-Output "  attempts     : $($job.attempts)"
      Write-Output "  client error : $($poll.Data.error)"
      Write-Output "  error code   : $($poll.Data.code)"
      $post = $poll.Data.post
      if ($post) {
        Write-Output "  post status  : $($post.status)"
        Write-Output "  variants     : $(@($post.variants).Count)"
        Write-Output "  media        : $(@($post.media).Count)"
      }
      return
    }
  }
  Write-Output '  still running after 80s'
}

$caption = Invoke-Json -Path '/api/ai/generate' -Method POST -Body @{
  contentType = 'PROMOTIONAL'; platform = 'INSTAGRAM'
  objective = 'Announce the new seasonal tasting menu'
  tone = 'friendly'; language = 'en'
}
Write-Output ''
Write-Output "Caption enqueue HTTP $($caption.Status) jobId=$($caption.Data.jobId)"
if ($caption.Data.jobId) { Watch-Job -Label 'Caption generation' -JobId $caption.Data.jobId }

$image = Invoke-Json -Path '/api/ai/images/generate' -Method POST -Body @{
  template = 'product'; ratio = '4:5'
  prompt = 'A ceramic espresso cup on pale stone in soft morning light'
}
Write-Output ''
Write-Output "Image enqueue HTTP $($image.Status) jobId=$($image.Data.jobId)"
if ($image.Data.jobId) { Watch-Job -Label 'Image generation' -JobId $image.Data.jobId }
