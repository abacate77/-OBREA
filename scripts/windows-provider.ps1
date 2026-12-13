# Windows provider for authorized, same-session targets. No global input or elevation.
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
if(-not ('ObreaNativeButton' -as [type])){
 Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class ObreaNativeButton {
 public delegate bool EnumWindowProc(IntPtr h, IntPtr l);
 [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr parent, EnumWindowProc callback, IntPtr l);
 public static IntPtr[] Children(IntPtr root) {
  var result = new List<IntPtr>();
  EnumChildWindows(root, delegate(IntPtr h, IntPtr l) { result.Add(h); return result.Count < 256; }, IntPtr.Zero);
  return result.ToArray();
 }
 [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder text, int size);
 [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)] public static extern IntPtr SendMessageTimeout(IntPtr h, uint msg, UIntPtr w, IntPtr l, uint flags, uint timeout, out UIntPtr result);
}
'@
}
function Invoke-ObreaButton {
 param([Parameter(Mandatory=$true)][IntPtr]$Handle,[Parameter(Mandatory=$true)][int]$TargetPid,[Parameter(Mandatory=$true)][string]$ExpectedName)
 $ErrorActionPreference='Stop'
 $proc=Get-Process -Id $TargetPid -ErrorAction Stop
 if($proc.SessionId -ne [Diagnostics.Process]::GetCurrentProcess().SessionId){throw 'Different session; refusing input'}
 [uint32]$owner=0
 [void][ObreaNativeButton]::GetWindowThreadProcessId($Handle,[ref]$owner)
 if($owner -ne $TargetPid -or ![ObreaNativeButton]::IsWindow($Handle) -or ![ObreaNativeButton]::IsWindowEnabled($Handle) -or ![ObreaNativeButton]::IsWindowVisible($Handle)){throw 'Invalid, disabled, hidden or foreign target'}
 $element=[System.Windows.Automation.AutomationElement]::FromHandle($Handle)
 if(!$element -or $element.Current.ProcessId -ne $TargetPid -or $element.Current.Name -cne $ExpectedName){throw 'Target identity mismatch'}
 $pattern=$null
 if($element.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern,[ref]$pattern)){
  $pattern.Invoke()
  return 'UIAutomation InvokePattern'
 }
 $class=New-Object Text.StringBuilder 256
 [void][ObreaNativeButton]::GetClassName($Handle,$class,$class.Capacity)
 if($class.ToString() -notmatch '^(Button|WindowsForms\d+\.BUTTON\..+)$'){throw 'No UIA InvokePattern and no supported native button class'}
 # Revalidate ownership immediately before bounded, native button activation.
 [void][ObreaNativeButton]::GetWindowThreadProcessId($Handle,[ref]$owner)
 if($owner -ne $TargetPid){throw 'Target changed'}
 [UIntPtr]$result=[UIntPtr]::Zero
 $ok=[ObreaNativeButton]::SendMessageTimeout($Handle,0x00F5,[UIntPtr]::Zero,[IntPtr]::Zero,0x0002,2000,[ref]$result)
 if($ok -eq [IntPtr]::Zero){throw 'Native activation failed or timed out; no retry'}
 return 'Win32 BM_CLICK fallback'
}

function Get-ObreaControlInfo {
 param([Parameter(Mandatory=$true)][IntPtr]$Handle,[Parameter(Mandatory=$true)][int]$TargetPid)
 $proc=Get-Process -Id $TargetPid -ErrorAction Stop
 if($proc.SessionId -ne [Diagnostics.Process]::GetCurrentProcess().SessionId){throw 'Different session'}
 [uint32]$owner=0
 [void][ObreaNativeButton]::GetWindowThreadProcessId($Handle,[ref]$owner)
 if($owner -ne $TargetPid -or ![ObreaNativeButton]::IsWindow($Handle)){throw 'Invalid or foreign target'}
 $el=[System.Windows.Automation.AutomationElement]::FromHandle($Handle)
 if(!$el -or $el.Current.ProcessId -ne $TargetPid){throw 'Control identity mismatch'}
 $class=New-Object Text.StringBuilder 256
 [void][ObreaNativeButton]::GetClassName($Handle,$class,$class.Capacity)
 $rect=$el.Current.BoundingRectangle
 [pscustomobject]@{handle=$Handle.ToInt64();pid=$TargetPid;name=$el.Current.Name;class=$class.ToString();type=$el.Current.ControlType.ProgrammaticName;enabled=[ObreaNativeButton]::IsWindowEnabled($Handle);visible=[ObreaNativeButton]::IsWindowVisible($Handle);patterns=@($el.GetSupportedPatterns()|ForEach-Object {$_.ProgrammaticName});bounds=@{x=$rect.X;y=$rect.Y;width=$rect.Width;height=$rect.Height}}
}

function Find-ObreaButtons {
 param([Parameter(Mandatory=$true)][IntPtr]$RootHandle,[Parameter(Mandatory=$true)][int]$TargetPid)
 $null=Get-ObreaControlInfo -Handle $RootHandle -TargetPid $TargetPid
 foreach($h in [ObreaNativeButton]::Children($RootHandle)){
  [uint32]$owner=0
  [void][ObreaNativeButton]::GetWindowThreadProcessId($h,[ref]$owner)
  if($owner -ne $TargetPid -or ![ObreaNativeButton]::IsWindowVisible($h)){continue}
  $class=New-Object Text.StringBuilder 256
  [void][ObreaNativeButton]::GetClassName($h,$class,$class.Capacity)
  if($class.ToString() -match '^(Button|WindowsForms\d+\.BUTTON\..+)$'){
   Get-ObreaControlInfo -Handle $h -TargetPid $TargetPid
  }
 }
}
