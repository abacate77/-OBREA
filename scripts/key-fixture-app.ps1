param([Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Windows.Forms,System.Drawing -TypeDefinition @'
using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Diagnostics;
public class ObreaKeysFixture:Form{
 readonly string folder;
 readonly Stopwatch clock=Stopwatch.StartNew();
 readonly Label label=new Label();
 int position=0;
 public ObreaKeysFixture(string dir){
  folder=dir;Text="OBREA owned key fixture";ClientSize=new Size(320,160);label.Text="Position: 0";label.Location=new Point(24,24);label.AutoSize=true;Controls.Add(label);
  Shown+=(s,e)=>{File.WriteAllText(Path.Combine(folder,"ready.txt"),Handle.ToInt64().ToString());};
 }
 protected override void WndProc(ref Message m){
  if(m.Msg==0x100||m.Msg==0x101){
   int key=m.WParam.ToInt32();
   if(key==37||key==39||key==32||key==113){
    if(m.Msg==0x100){if(key==39)position++;if(key==37)position--;if(key==32)position=0;label.Text="Position: "+position;}
    File.AppendAllText(Path.Combine(folder,"keys.csv"),clock.ElapsedMilliseconds+","+(m.Msg==0x100?"down":"up")+","+key+","+position+Environment.NewLine);
    m.Result=IntPtr.Zero;return;
   }
  }
  base.WndProc(ref m);
 }
}
'@
$form=New-Object ObreaKeysFixture($Output)
$timer=New-Object Windows.Forms.Timer
$timer.Interval=20000;$timer.Add_Tick({$timer.Stop();$form.Close()});$timer.Start()
try{[void]$form.ShowDialog()}finally{$timer.Dispose();$form.Dispose()}
