param([string]$Root=(Join-Path $env:LOCALAPPDATA 'ObungaREA'))
$ErrorActionPreference='Stop'
$Root=[IO.Path]::GetFullPath($Root)
$lock=Get-Content (Join-Path $PSScriptRoot 'tools.lock.json') -Raw | ConvertFrom-Json
$dest=Join-Path $Root 'tools'
New-Item -ItemType Directory -Force $dest|Out-Null
foreach($item in $lock.windowsX64){
 $zip=Join-Path $dest ($item.name+'.zip')
 $dir=Join-Path $dest $item.name
 if(!(Test-Path $zip)){
  $partial=$zip+'.partial'
  curl.exe -fL --max-time 180 -o $partial $item.url
  if($LASTEXITCODE){throw 'Download failed'}
  if((Get-FileHash -Algorithm SHA256 $partial).Hash -ne $item.sha256){throw 'Hash mismatch'}
  Move-Item -LiteralPath $partial -Destination $zip
 }
 if((Get-FileHash -Algorithm SHA256 $zip).Hash -ne $item.sha256){throw "Hash mismatch: $zip"}
 if(!(Test-Path $dir)){Expand-Archive -LiteralPath $zip -DestinationPath $dir}
 $exe=Join-Path $dir $item.exe
 if(!(Test-Path $exe)){throw "Missing $exe"}
 if($item.name -eq 'scrcpy'){& $exe --version}else{& $exe -version}
 if($LASTEXITCODE){throw "Provider failed: $($item.name)"}
}
