param([int[]]$Ports = @(3000, 4000))
foreach ($port in $Ports) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $conns) { Write-Host "port $port free"; continue }
  foreach ($pid in ($conns.OwningProcess | Sort-Object -Unique)) {
    $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
    Write-Host ("port {0} held by PID {1} ({2}) - stopping" -f $port, $pid, $proc.ProcessName)
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
  }
}
Start-Sleep -Seconds 3
foreach ($port in $Ports) {
  $still = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  Write-Host ("port {0} now: {1}" -f $port, $(if ($still) { "STILL HELD" } else { "free" }))
}