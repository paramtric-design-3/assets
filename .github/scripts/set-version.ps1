# Sets the app version in tauri.conf.json, Cargo.toml and package.json.
# With -Sign it also turns on signed updater files and puts the updater public key in the config.
param([Parameter(Mandatory = $true)][string]$Version, [switch]$Sign)
$ErrorActionPreference = 'Stop'
$configPath = 'app/src-tauri/tauri.conf.json'
$config = Get-Content $configPath -Raw | ConvertFrom-Json
$config.version = $Version
if ($Sign) {
  if (!$env:UPDATER_PUBLIC_KEY) { throw 'TAURI_UPDATER_PUBLIC_KEY is not set.' }
  $config.plugins.updater.pubkey = $env:UPDATER_PUBLIC_KEY.Trim()
  $config.bundle | Add-Member -NotePropertyName createUpdaterArtifacts -NotePropertyValue $true -Force
}
$config | ConvertTo-Json -Depth 30 | Set-Content $configPath -Encoding utf8NoBOM

$cargoPath = 'app/src-tauri/Cargo.toml'
$cargo = Get-Content $cargoPath -Raw
$cargo = [regex]::Replace($cargo, '(?m)^version\s*=\s*"[^"]+"', { param($m) 'version = "' + $Version + '"' }, 1)
Set-Content $cargoPath $cargo -Encoding utf8NoBOM

$packagePath = 'app/package.json'
$package = Get-Content $packagePath -Raw | ConvertFrom-Json
$package.version = $Version
$package | ConvertTo-Json -Depth 20 | Set-Content $packagePath -Encoding utf8NoBOM
