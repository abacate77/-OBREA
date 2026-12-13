using System;
using System.Diagnostics;
using FlaUI.UIA2;
using FlaUI.UIA3;
using FlaUI.Core.AutomationElements;
using FlaUI.Core;
internal static class Program {
 [STAThread]
 static int Main(string[] args) {
  // Probe only the OBREA-owned fixture launched by the test harness.
  if(args.Length != 2 || !int.TryParse(args[0],out var pid) || !long.TryParse(args[1],out var hwnd)) return 2;
  using var p=Process.GetProcessById(pid);
  if(p.SessionId!=Process.GetCurrentProcess().SessionId) return 2;
  foreach(var kind in new[]{"UIA2","UIA3"}) {
   try {
    using AutomationBase automation=kind=="UIA2" ? new UIA2Automation() : new UIA3Automation();
    var root=automation.FromHandle(new IntPtr(hwnd));
    if(root.Properties.ProcessId.Value!=pid || root.Name!="OBREA Windows fixture") throw new InvalidOperationException("Foreign window");
    var elements=root.FindAllDescendants();
    Console.WriteLine($"{kind}: fixture recognized, {elements.Length} descendants");
   } catch(Exception ex) { Console.Error.WriteLine($"{kind}: {ex.GetType().Name}: {ex.Message}"); return 1; }
  }
  return 0;
 }
}
