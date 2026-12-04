param([Parameter(Mandatory=$true)][string]$ZipPath)
$ErrorActionPreference = 'Stop'
$source = (Resolve-Path -LiteralPath $ZipPath).Path
$expected = @('3d08d65a30b8b31a1ff3d30eb6ebf7983f5a148951604a4843d8a262bc8dd267','cb5fe293b6cd99b4fce7f744202bd16a37be90204b918ee86969f33e6b6c6754')
if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant() -notin $expected) { throw 'Archive checksum does not match the verified KappaDex v0.1/v0.2 packs.' }
$homeDir = Join-Path $HOME '.kappadex-live'
$dest = Join-Path $homeDir 'library-pack'
if (Test-Path -LiteralPath $dest) { throw 'Library already exists. Move it to a backup location first; nothing overwritten.' }
New-Item -ItemType Directory -Path $homeDir -Force | Out-Null
$temp = Join-Path $homeDir ('import-' + [guid]::NewGuid().ToString())
try {
 Expand-Archive -LiteralPath $source -DestinationPath $temp
 if (!(Test-Path -LiteralPath (Join-Path $temp 'catalog.json'))) { throw 'Catalog missing.' }
 Move-Item -LiteralPath $temp -Destination $dest
 Write-Host "Installed private pack: $dest"
} finally { if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force } }
