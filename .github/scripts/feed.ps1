# Copies the built installer into release/ and writes latest.json for the in-app updater.
param([Parameter(Mandatory = $true)][string]$Version, [Parameter(Mandatory = $true)][string]$Tag, [string]$Notes = '')
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path release | Out-Null
$installers = @(Get-ChildItem app/src-tauri/target/release/bundle/nsis/*.exe -File)
if ($installers.Count -ne 1) { throw 'Expected one Windows installer.' }
$signaturePath = $installers[0].FullName + '.sig'
if (!(Test-Path $signaturePath)) { throw 'The installer has no updater signature.' }
$signature = (Get-Content $signaturePath -Raw).Trim()
if (!$signature) { throw 'The installer signature is empty.' }
# The feed names an installer with the version in its name, so an update in progress never picks up a newer build.
$versioned = "AssetManager-setup-$Version.exe"
Copy-Item $installers[0].FullName "release/$versioned"
Copy-Item $installers[0].FullName 'release/AssetManager-setup.exe'
$manifest = @{
  version = $Version
  notes = $Notes
  pub_date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  platforms = @{ 'windows-x86_64' = @{ signature = $signature; url = "https://github.com/$env:GITHUB_REPOSITORY/releases/download/$Tag/$versioned" } }
}
$manifest | ConvertTo-Json -Depth 10 | Set-Content 'release/latest.json' -Encoding utf8NoBOM
"INSTALLER=$versioned" >> $env:GITHUB_ENV
