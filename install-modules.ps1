param([string]$Root=(Join-Path $env:LOCALAPPDATA 'ObungaREA'),[string]$OnlyId)
$ErrorActionPreference='Stop'
$lock=Get-Content (Join-Path $PSScriptRoot 'modules.lock.json') -Raw | ConvertFrom-Json
$dir=Join-Path $Root 'modules'
New-Item -ItemType Directory -Force $dir|Out-Null
if($OnlyId -and !(@($lock.entries | Where-Object {$_.kind -eq 'reference' -and $_.id -ceq $OnlyId}).Count -eq 1)){throw 'Unknown reference ID'}
foreach($item in $lock.entries){
 if($OnlyId -and $item.id -cne $OnlyId){continue}
 if($item.kind -ne 'reference'){continue}
 $target=Join-Path $dir $item.id
 try{
  if(!(Test-Path $target)){
   git init -q $target; if($LASTEXITCODE){throw 'init'}
   git -C $target remote add origin ('https://github.com/'+$item.repo+'.git'); if($LASTEXITCODE){throw 'remote'}
   git -C $target config core.hooksPath NUL
   git -C $target config core.autocrlf false
   git -C $target sparse-checkout init --no-cone; if($LASTEXITCODE){throw 'sparse init'}
   $patterns=@('/LICENSE*','/NOTICE*','/COPYING*','/README*')+@($item.paths|ForEach-Object {'/'+$_})
   $patterns | git -C $target sparse-checkout set --no-cone --stdin; if($LASTEXITCODE){throw 'sparse paths'}
  }
  if(!(Test-Path (Join-Path $target '.git'))){throw 'Existing non-repository directory'}
  $origin=git -C $target remote get-url origin
  if($origin -ne ('https://github.com/'+$item.repo+'.git')){throw 'Remote mismatch'}
  $head=git -C $target rev-parse --quiet --verify HEAD
  if($LASTEXITCODE -ne 0){
   git -C $target -c protocol.file.allow=never fetch --depth 1 --filter=blob:none origin $item.commit
   if($LASTEXITCODE){throw 'fetch'}
   git -C $target checkout -q --detach FETCH_HEAD; if($LASTEXITCODE){throw 'checkout'}
  }
  $head=git -C $target rev-parse HEAD
  if($head -ne $item.commit){throw 'Pinned revision mismatch'}
  $missing=@($item.paths|Where-Object {!(Test-Path (Join-Path $target $_))})
  if($missing.Count){throw ('Missing paths: '+($missing -join ', '))}
  Write-Output ('REFERENCE_OK '+$item.id+' '+$head)
 }catch{Write-Output ('REFERENCE_FAILED '+$item.id+' '+$_.Exception.Message); if($OnlyId){throw}}
}
# Checkouts are inert reference materials; this script never runs upstream code.
