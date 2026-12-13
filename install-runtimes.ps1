param([string]$Root=(Join-Path $env:LOCALAPPDATA 'ObungaREA'),[switch]$JavaScript,[switch]$Python,[switch]$FlaUI,[switch]$Media,[string]$OnlyArchive)
$ErrorActionPreference='Stop'
$Root=[IO.Path]::GetFullPath($Root)
if(!$JavaScript -and !$Python -and !$FlaUI -and !$Media){throw 'Select one or more runtime groups explicitly'}
if($JavaScript){
 $dest=Join-Path $Root 'runtime-js'
 New-Item -ItemType Directory -Force $dest|Out-Null
 Copy-Item "$PSScriptRoot\runtime-deps\package*.json" $dest -Force
 Push-Location $dest
 try{npm.cmd ci --ignore-scripts --no-audit --no-fund; if($LASTEXITCODE){throw 'npm ci failed'}}finally{Pop-Location}
}
if($Python){
 $env:UV_CACHE_DIR="$Root\cache\uv"
 $env:UV_PYTHON_INSTALL_DIR="$Root\tools\python"
 uv python install 3.12.15; if($LASTEXITCODE){throw 'Python install failed'}
 if(!(Test-Path "$Root\runtime-python\Scripts\python.exe")){uv venv --python 3.12.15 "$Root\runtime-python";if($LASTEXITCODE){throw 'venv failed'}}
 uv pip install --python "$Root\runtime-python\Scripts\python.exe" --only-binary :all: -r "$PSScriptRoot\runtime-deps\requirements-windows.txt"
 if($LASTEXITCODE){throw 'Python dependencies failed'}
}
if($FlaUI){
 $env:NUGET_PACKAGES="$Root\cache\nuget"
 $env:DOTNET_CLI_HOME="$Root\cache\dotnet"
 $env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
 $env:DOTNET_GENERATE_ASPNET_CERTIFICATE='false'
 dotnet build "$PSScriptRoot\adapters\flaui\Obrea.FlaUI.csproj" -o "$Root\runtime-flaui" --nologo
 if($LASTEXITCODE){throw 'FlaUI build failed'}
}
if($Media){
 $lock=Get-Content "$PSScriptRoot\runtime-deps\archives.lock.json" -Raw|ConvertFrom-Json
 $dest=Join-Path $Root 'tools'; New-Item -ItemType Directory -Force $dest|Out-Null
 if($OnlyArchive -and !(@($lock | Where-Object {$_.id -ceq $OnlyArchive}).Count -eq 1)){throw 'Unknown archive ID'}
 foreach($item in $lock){
  if($OnlyArchive -and $item.id -cne $OnlyArchive){continue}
  $zip=Join-Path $dest $item.archive
  if(!(Test-Path $zip)){
   curl.exe -fL --max-time 180 -o "$zip.partial" $item.url
   if($LASTEXITCODE){throw 'Archive download failed'}
   if((Get-FileHash "$zip.partial" -Algorithm SHA256).Hash -ne $item.sha256){throw 'Archive hash mismatch'}
   Move-Item -LiteralPath "$zip.partial" -Destination $zip
  }
  if((Get-FileHash $zip -Algorithm SHA256).Hash -ne $item.sha256){throw 'Archive hash mismatch'}
  $dir=Join-Path $dest $item.id
  if(!(Test-Path $dir)){Expand-Archive -LiteralPath $zip -DestinationPath $dir}
 }
}
Write-Output 'Selected runtimes installed; perform module selftests separately. Models and external services are not activated.'
