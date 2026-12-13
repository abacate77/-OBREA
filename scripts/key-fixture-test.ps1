param([Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
if(Test-Path $Output){throw 'Use fresh fixture directory'}
New-Item -ItemType Directory $Output|Out-Null
. (Join-Path $PSScriptRoot 'windows-provider.ps1')
$app=Join-Path $PSScriptRoot 'key-fixture-app.ps1'
$child=Start-Process powershell.exe -ArgumentList @('-NoProfile','-STA','-File',('"' + $app + '"'),'-Output',('"' + $Output + '"')) -PassThru
try{
 $ready=Join-Path $Output 'ready.txt';$deadline=(Get-Date).AddSeconds(10)
 do{Start-Sleep -Milliseconds 100;$child.Refresh()}until((Test-Path $ready) -or $child.HasExited -or (Get-Date) -gt $deadline)
 if($child.HasExited -or !(Test-Path $ready)){throw 'Fixture not ready'}
 $handle=[IntPtr]([long]([IO.File]::ReadAllText($ready)))
 $info=Get-ObreaControlInfo -Handle $handle -TargetPid $child.Id
 if($info.name -ne 'OBREA owned key fixture'){throw 'Wrong fixture'}
 $sequence=@(@{t=0;k=39;m=256},@{t=100;k=39;m=257},@{t=200;k=39;m=256},@{t=300;k=39;m=256},@{t=400;k=39;m=257},@{t=500;k=37;m=256},@{t=600;k=37;m=257},@{t=700;k=32;m=256},@{t=800;k=32;m=257},@{t=900;k=113;m=256},@{t=1000;k=113;m=257})
 function Replay($events) {
  $clock=[Diagnostics.Stopwatch]::StartNew()
  foreach($step in $events){
   $delay=$step.t-$clock.ElapsedMilliseconds;if($delay -gt 0){Start-Sleep -Milliseconds $delay}
   [uint32]$owner=0;[void][ObreaNativeButton]::GetWindowThreadProcessId($handle,[ref]$owner)
   if($owner -ne $child.Id -or $child.HasExited){throw 'Target changed'}
   [UIntPtr]$value=[UIntPtr]::Zero
   $ok=[ObreaNativeButton]::SendMessageTimeout($handle,[uint32]$step.m,[UIntPtr]([uint32]$step.k),[IntPtr]::Zero,2,1000,[ref]$value)
   if($ok -eq [IntPtr]::Zero){throw 'Scoped fixture message failed'}
  }
 }
 Replay $sequence
 $captured=@(Get-Content (Join-Path $Output 'keys.csv')|ConvertFrom-Csv -Header t,kind,key,pos)
 if($captured.Count -ne 11){throw 'Unexpected recorded event count'}
 $origin=[long]$captured[0].t
 $replay=@(foreach($e in $captured){@{t=([long]$e.t-$origin);k=[int]$e.key;m=$(if($e.kind -eq 'down'){256}else{257})}})
 $replay|ConvertTo-Json -Depth 4|Set-Content (Join-Path $Output 'recorded-sequence.json') -Encoding UTF8
 Replay $replay
 $lines=@(Get-Content (Join-Path $Output 'keys.csv'))
 if($lines.Count -ne 22){throw ('Unexpected event count '+$lines.Count)}
 $a=@($lines[0..10]|ConvertFrom-Csv -Header t,kind,key,pos)
 $b=@($lines[11..21]|ConvertFrom-Csv -Header t,kind,key,pos)
 $same=$true;$max=0
 for($i=0;$i -lt 11;$i++){
  if(($a[$i].kind -ne $b[$i].kind -or $a[$i].key -ne $b[$i].key -or $a[$i].pos -ne $b[$i].pos)){$same=$false}
  $delta=[Math]::Abs(([long]$a[$i].t-[long]$a[0].t)-([long]$b[$i].t-[long]$b[0].t));$max=[Math]::Max($max,$delta)
 }
 $result=@{pass=($same -and $max -lt 200 -and $b[10].pos -eq '0');eventsPerRun=11;exactKeysAndState=$same;maxTimingDeltaMs=$max;scope='Own fixture WndProc only; no global key capture or input; not arbitrary Windows software'}
 $result|ConvertTo-Json -Depth 4|Set-Content (Join-Path $Output 'result.json') -Encoding UTF8
 $result|ConvertTo-Json -Compress
 if(!$result.pass){throw 'Key fixture regression'}
}finally{if(!$child.HasExited){$child.CloseMainWindow()|Out-Null;if(!$child.WaitForExit(2000)){Stop-Process -Id $child.Id -Force}}}
