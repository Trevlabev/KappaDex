# KappaDex overlay acquisition - downloads only, no third-party execution.
# Windows PowerShell 5.1 / PowerShell 7; Git required for repository snapshots.
[CmdletBinding()]
param(
    [string]$Root = (Join-Path $HOME 'Downloads\KappaDex\Overlay Ecosystem'),
    [switch]$IncludeLibraries,
    [switch]$IncludeMediaPipe,
    [switch]$SkipRepositories,
    [switch]$SkipKenney
)
$ErrorActionPreference = 'Stop'
$Root = [IO.Path]::GetFullPath($Root)
# Do not allow raw acquisitions anywhere inside a Git working tree.
$ancestor = $Root
while ($ancestor) {
    if (Test-Path -LiteralPath (Join-Path $ancestor '.git')) {
        throw "Choose an acquisition folder outside Git: $ancestor"
    }
    $parent = Split-Path -Parent $ancestor
    if (!$parent -or $parent -eq $ancestor) { break }
    $ancestor = $parent
}
$dirs = @('01 Upstream Source Snapshots','02 Original Asset Packs',
    '03 License and Provenance','04 Review and Quarantine',
    '05 Approved Working Assets','06 Theme and Widget Prototypes','07 Release Exports')
foreach ($dir in $dirs) {
    New-Item -ItemType Directory -Path (Join-Path $Root $dir) -Force | Out-Null
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$run = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfffZ') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8)
$manifest = Join-Path (Join-Path $Root $dirs[2]) "acquisition-$run.csv"
$repos = @(
    'hardclaws/Clawmark',
    'Readek/Pokemon-Stream-Tool',
    'Scoooom/Pokerogue-Overlay',
    'detekoi/static-browser-overlays',
    'OverlayKit/overlaykit',
    'MrDemonWolf/howlbox',
    'streamwizard/streamwizard',
    'ched-dev/obs-overlays'
)
if ($IncludeLibraries) {
    $repos += @('tabler/tabler-icons','lucide-icons/lucide','juliangarnier/anime',
        'tsparticles/tsparticles','pixijs/pixijs','catdad/canvas-confetti',
        'twurple/twurple','obs-websocket-community-projects/obs-websocket-js',
        'konvajs/konva','fabricjs/fabric.js','daybrush/moveable',
        'brianchirls/Seriously.js','Tonejs/Tone.js','goldfire/howler.js',
        'katspaugh/wavesurfer.js','airbnb/lottie-web')
}
# MediaPipe is a large multi-platform source tree; acquire only by explicit opt-in.
if ($IncludeMediaPipe) { $repos += 'google-ai-edge/mediapipe' }
$packs = @(
    @{Slug='ui-pack-sci-fi'; Url='https://kenney.nl/media/pages/assets/ui-pack-sci-fi/b67c2acd31-1724181109/kenney_ui-pack-space-expansion.zip'},
    @{Slug='pattern-pack'; Url='https://kenney.nl/media/pages/assets/pattern-pack/e787377a73-1721940715/kenney_pattern-pack.zip'},
    @{Slug='ui-pack-rpg-expansion'; Url='https://kenney.nl/media/pages/assets/ui-pack-rpg-expansion/7ec4a46657-1677661824/kenney_ui-pack-rpg-expansion.zip'},
    @{Slug='ui-pack'; Url='https://kenney.nl/media/pages/assets/ui-pack/f651646eab-1718203990/kenney_ui-pack.zip'},
    @{Slug='interface-sounds'; Url='https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip'}
)
function Save-Archive {
    param([string]$Name,[string]$Source,[string]$Url,[string]$Revision,[string]$Folder,[string]$LicenseHint)
    $tmp = Join-Path $Folder ('.partial-' + [Guid]::NewGuid().ToString('N'))
    try {
        Invoke-WebRequest -Uri $Url -OutFile $tmp -UseBasicParsing -TimeoutSec 300
        $zip = [IO.Compression.ZipFile]::OpenRead($tmp)
        try { if ($zip.Entries.Count -eq 0) { throw 'Empty ZIP' } } finally { $zip.Dispose() }
        $hash = (Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash.ToLowerInvariant()
        $file = Join-Path $Folder ("$Name-$hash.zip")
        if (Test-Path -LiteralPath $file) {
            if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) {
                throw 'Existing archive checksum mismatch'
            }
        } else { Move-Item -LiteralPath $tmp -Destination $file }
        [pscustomobject]@{
            source=$Source; download_url=$Url; revision=$Revision
            acquired_utc=[DateTime]::UtcNow.ToString('o'); file=(Split-Path -Leaf $file)
            bytes=(Get-Item -LiteralPath $file).Length; sha256=$hash
            license_hint=$LicenseHint; review_status='PENDING'; status='Downloaded'; error=''
        }
    } finally {
        if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force }
    }
}
function Save-Failure {
    param([string]$Source,[string]$Url,[string]$Revision,[string]$Message)
    [pscustomobject]@{
        source=$Source; download_url=$Url; revision=$Revision
        acquired_utc=[DateTime]::UtcNow.ToString('o'); file=''; bytes=0; sha256=''
        license_hint='UNVERIFIED'; review_status='PENDING'; status='Failed'; error=$Message
    }
}
function Record-Result {
    param($Row)
    $Row | Export-Csv -LiteralPath $manifest -Append -NoTypeInformation -Encoding UTF8
    Write-Host ("{0}: {1}" -f $Row.status,$Row.source)
    if ($Row.status -eq 'Failed') { Write-Warning $Row.error }
}
if (!$SkipRepositories) {
    $git = Get-Command git -ErrorAction SilentlyContinue
    foreach ($repo in $repos) {
        $source = "https://github.com/$repo"
        $revision = ''; $url = ''
        try {
            if (!$git) { throw 'Git not installed. Install Git or use -SkipRepositories.' }
            $head = & git -c credential.helper= ls-remote "$source.git" HEAD
            if ($LASTEXITCODE -ne 0 -or !$head) { throw 'Could not resolve repository HEAD' }
            $revision = ([string](@($head)[0]) -split '\s+')[0]
            if ($revision -notmatch '^[a-f0-9]{40}$') { throw 'Invalid commit SHA' }
            $url = "https://codeload.github.com/$repo/zip/$revision"
            $name = ($repo -replace '/','--') + '-' + $revision.Substring(0,12)
            $row = Save-Archive -Name $name -Source $source -Url $url -Revision $revision -Folder (Join-Path $Root $dirs[0]) -LicenseHint 'Review upstream LICENSE and individual asset rights'
        } catch { $row = Save-Failure -Source $source -Url $url -Revision $revision -Message $_.Exception.Message }
        Record-Result $row
    }
}
if (!$SkipKenney) {
    foreach ($pack in $packs) {
        $source = "https://kenney.nl/assets/$($pack.Slug)"
        try {
            $row = Save-Archive -Name ("kenney-" + $pack.Slug) -Source $source -Url $pack.Url -Revision 'Publisher archive; SHA256 identifies bytes' -Folder (Join-Path $Root $dirs[1]) -LicenseHint 'CC0 indicated by publisher; verify pack'
        } catch { $row = Save-Failure -Source $source -Url $pack.Url -Revision '' -Message $_.Exception.Message }
        Record-Result $row
    }
}
if (Test-Path -LiteralPath $manifest) {
    $rows = @(Import-Csv -LiteralPath $manifest)
    $failed = @($rows | Where-Object status -eq 'Failed').Count
    Write-Host "Manifest: $manifest"
    Write-Host "Acquired: $($rows.Count - $failed); failed: $failed"
    if ($failed) { throw 'Some downloads failed. See acquisition CSV; successful archives retained.' }
} else { Write-Host 'No sources selected.' }
Write-Host 'All archives remain pending review. No extraction, installation, upload or Git changes performed.'
