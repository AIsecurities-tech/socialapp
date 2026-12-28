# Guards the ASCII-only rule for the PowerShell verification scripts.
#
#   npm run check:ascii
#
# Why this exists: PowerShell 5.1 reads a BOM-less UTF-8 file as ANSI. A UTF-8
# em dash (bytes E2 80 94) then decodes to three characters whose last one
# (byte 94) is a right-double-quote, which PowerShell accepts as a string
# delimiter. The enclosing string terminates early and the parser silently
# swallows the following lines until quotes rebalance -- no error is raised.
#
# This is not hypothetical. A single em dash in verify-all.ps1 ate 38 client
# checks plus the admin sign-in, and because the admin session object was never
# created the remaining admin checks ran unauthenticated and reported 60 bogus
# 401/307 "auth failures". The suite looked like a broken application when the
# application was fine.

$ErrorActionPreference = "Stop"
$scriptDir = $PSScriptRoot
$failed = @()
$checked = 0

foreach ($file in (Get-ChildItem -Path $scriptDir -Filter *.ps1 | Sort-Object Name)) {
    $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
    $offenders = @()
    for ($i = 0; $i -lt $bytes.Length; $i++) {
        if ($bytes[$i] -gt 127) { $offenders += $i }
    }
    $checked++
    if ($offenders.Count -gt 0) {
        $text = [System.Text.Encoding]::UTF8.GetString($bytes)
        $lines = $text -split "`r?`n"
        $badLines = @()
        for ($n = 0; $n -lt $lines.Count; $n++) {
            if ($lines[$n] -match '[^\x00-\x7F]') { $badLines += ($n + 1) }
        }
        $failed += [pscustomobject]@{
            Name  = $file.Name
            Count = $offenders.Count
            Lines = ($badLines -join ", ")
        }
    }
}

if ($failed.Count -eq 0) {
    Write-Output "PASS  $checked PowerShell script(s) are ASCII-only."
    exit 0
}

Write-Output "FAIL  non-ASCII bytes found in $($failed.Count) of $checked PowerShell script(s):"
foreach ($entry in $failed) {
    Write-Output ("      {0}  ({1} byte(s), line(s): {2})" -f $entry.Name, $entry.Count, $entry.Lines)
}
Write-Output ""
Write-Output "      PowerShell 5.1 can silently skip entire blocks of these files."
Write-Output "      Replace the characters with ASCII equivalents (- for dashes, straight quotes)."
exit 1
