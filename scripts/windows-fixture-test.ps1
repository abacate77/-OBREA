param([Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
if(Test-Path $Output){throw 'Use a new fixture output directory'}
New-Item -ItemType Directory -Force $Output|Out-Null
. (Join-Path $PSScriptRoot 'windows-provider.ps1')
$app=Join-Path $PSScriptRoot 'windows-fixture-app.ps1'
$child=Start-Process powershell.exe -ArgumentList @('-NoProfile','-STA','-File',('"' + $app + '"'),'-Output',('"' + $Output + '"')) -PassThru
function Wait-Marker([string]$name,[int]$seconds){
 $deadline=(Get-Date).AddSeconds($seconds)
 $marker=Join-Path $Output $name
 do{Start-Sleep -Milliseconds 100;$child.Refresh()}until((Test-Path $marker) -or $child.HasExited -or (Get-Date) -gt $deadline)
 if($child.HasExited -or !(Test-Path $marker)){throw "Missing fixture marker: $name"}
}
try{
 Wait-Marker 'ready.txt' 12
 $rootHandle=[IntPtr]([long]([IO.File]::ReadAllText((Join-Path $Output 'ready.txt'))))
 $candidates=@(Find-ObreaButtons -RootHandle $rootHandle -TargetPid $child.Id | Where-Object {$_.name -ceq 'Settings'})
 if($candidates.Count -ne 1){throw 'Expected a unique owned Settings button'}
 $handle=[IntPtr]([long]$candidates[0].handle)
 $homeControl=Get-ObreaControlInfo -Handle $handle -TargetPid $child.Id
 $wrongNameRejected=$false
 try{Invoke-ObreaButton -Handle $handle -TargetPid $child.Id -ExpectedName 'Wrong target'|Out-Null}catch{$wrongNameRejected=$true}
 $wrongPidRejected=$false
 try{Invoke-ObreaButton -Handle $handle -TargetPid $PID -ExpectedName 'Settings'|Out-Null}catch{$wrongPidRejected=$true}
 if(!$wrongNameRejected -or !$wrongPidRejected -or (Test-Path (Join-Path $Output 'clicked.txt'))){throw 'Negative target validation failed'}
 $method=Invoke-ObreaButton -Handle $handle -TargetPid $child.Id -ExpectedName 'Settings'
 Wait-Marker 'clicked.txt' 4
 $settings=Get-ObreaControlInfo -Handle $handle -TargetPid $child.Id
 $method2=Invoke-ObreaButton -Handle $handle -TargetPid $child.Id -ExpectedName 'Back'
 Wait-Marker 'returned.txt' 4
 $returned=Get-ObreaControlInfo -Handle $handle -TargetPid $child.Id
 if($homeControl.name -ne 'Settings' -or $settings.name -ne 'Back' -or $returned.name -ne 'Settings'){throw 'Navigation mismatch'}
 $hash1=(Get-FileHash (Join-Path $Output 'home.png')).Hash
 $hash2=(Get-FileHash (Join-Path $Output 'settings.png')).Hash
 if($hash1 -eq $hash2){throw 'State screenshots did not change'}
 $result=@{pass=$true;states=3;transitions=2;wrongNameRejected=$wrongNameRejected;wrongPidRejected=$wrongPidRejected;actions=@($method,$method2);capture='DrawToBitmap of owned fixture';screenshotsDifferent=$true;controls=@($homeControl,$settings,$returned)}
 $result|ConvertTo-Json -Depth 6|Set-Content (Join-Path $Output 'result.json') -Encoding UTF8
 $result|ConvertTo-Json -Depth 6 -Compress
}finally{if(!$child.HasExited){$child.CloseMainWindow()|Out-Null;if(!$child.WaitForExit(2000)){Stop-Process -Id $child.Id -Force}}}
