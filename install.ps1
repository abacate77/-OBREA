param([string]$Root = (Join-Path $env:LOCALAPPDATA 'ObungaREA'), [switch]$SkipEngineDownload)
$ErrorActionPreference='Stop'
$source=$PSScriptRoot
$Root=[IO.Path]::GetFullPath($Root)
$lock=Get-Content (Join-Path $source 'engines.lock.json') -Raw | ConvertFrom-Json
foreach($tool in 'git','node'){if(!(Get-Command $tool -ErrorAction SilentlyContinue)){throw "$tool is required"}}
New-Item -ItemType Directory -Force "$Root\engines","$Root\sessions" | Out-Null
foreach($name in 'rea','companion','games','craft'){
  $item=$lock.engines.$name; $dest=Join-Path "$Root\engines" $name
  if(!(Test-Path "$dest\.git")){
    if($SkipEngineDownload){Write-Warning "$name missing; skipped"; continue}
    if(Test-Path $dest){throw "Refusing to overwrite $dest"}
    git init $dest; if($LASTEXITCODE){throw "git init failed"}
    git -C $dest remote add origin $item.repository; if($LASTEXITCODE){throw "remote failed"}
    git -C $dest fetch --depth 1 origin $item.commit; if($LASTEXITCODE){throw "fetch failed"}
    git -C $dest checkout --detach FETCH_HEAD; if($LASTEXITCODE){throw "checkout failed"}
  }
  $actual=git -C $dest rev-parse HEAD
  if($LASTEXITCODE -or $actual -ne $item.commit){throw "$name revision mismatch; existing files preserved"}
}
$craft=$lock.engines.craft.windowsX64
$zip="$Root\engines\craft-portable-0.7.0.zip"; $folder="$Root\engines\craft-portable"
if(!$SkipEngineDownload){
  if(!(Test-Path $zip)){Invoke-WebRequest -UseBasicParsing $craft.url -OutFile $zip}
  if((Get-FileHash -Algorithm SHA256 $zip).Hash -ne $craft.sha256){throw 'Craft hash mismatch'}
  if(!(Test-Path $folder)){Expand-Archive -LiteralPath $zip -DestinationPath $folder}
  $exe=Join-Path $folder $craft.cli
  if(!(Test-Path $exe) -or (Get-AuthenticodeSignature $exe).Status -ne 'Valid'){throw 'Craft CLI signature or file check failed'}
}
New-Item -ItemType Directory -Force "$Root\scripts" | Out-Null
Copy-Item "$source\scripts\*.mjs" "$Root\scripts" -Force
Copy-Item "$source\scripts\*.ps1" "$Root\scripts" -Force
foreach($file in 'engines.lock.json','obunga.mjs','modules.lock.json','MODULES.md','MODULE_TESTS.md','WORKFLOW.md','CORE_SYSTEMS.md','ADVANCED_SYSTEMS.md','DEPENDENCY_CONSENT.md','MOTION_INPUT.md','install-modules.ps1','install-runtimes.ps1','install-media.ps1','tools.lock.json'){Copy-Item (Join-Path $source $file) -Destination $Root -Force}
New-Item -ItemType Directory -Force "$Root\runtime-deps","$Root\adapters\flaui" | Out-Null
Copy-Item "$source\runtime-deps\*" "$Root\runtime-deps" -Force
Copy-Item "$source\adapters\flaui\*.cs","$source\adapters\flaui\*.csproj" "$Root\adapters\flaui" -Force
$skill=Join-Path $env:USERPROFILE '.agents\skills\obrea'
New-Item -ItemType Directory -Force $skill | Out-Null
if(Test-Path "$skill\SKILL.md"){Copy-Item "$skill\SKILL.md" "$Root\skill-previous-$(Get-Date -Format yyyyMMdd-HHmmss).md"}
Copy-Item "$source\skills\obrea\SKILL.md" "$skill\SKILL.md" -Force
[IO.File]::WriteAllText("$skill\root.txt",$Root)
node "$Root\obunga.mjs" doctor
Write-Output 'Restart Codex and invoke $obrea. REA MCP setup is separate if not already registered.'
