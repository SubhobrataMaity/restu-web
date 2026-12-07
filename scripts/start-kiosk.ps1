param(
  [string]$Url = 'http://localhost:3001',
  [ValidateSet('Chrome', 'Edge')]
  [string]$Browser = 'Chrome'
)

$candidates = if ($Browser -eq 'Chrome') {
  @(
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe')
  )
} else {
  @(
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')
  )
}

$browserPath = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $browserPath) {
  throw "$Browser was not found in its standard installation folder."
}

$profilePath = Join-Path $env:LOCALAPPDATA 'RestauPOS\KioskBrowser'
New-Item -ItemType Directory -Path $profilePath -Force | Out-Null

Start-Process -FilePath $browserPath -ArgumentList @(
  '--kiosk-printing',
  "--user-data-dir=`"$profilePath`"",
  $Url
)
