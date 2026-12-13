param([Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$form=New-Object Windows.Forms.Form
$form.Text='OBREA Windows fixture'
$form.Size=New-Object Drawing.Size(360,220)
$form.StartPosition='CenterScreen'
$label=New-Object Windows.Forms.Label
$label.Name='StatusLabel'
$label.Text='Home'
$label.AutoSize=$true
$label.Location=New-Object Drawing.Point(24,24)
$button=New-Object Windows.Forms.Button
$button.Name='NextButton'
$button.Text='Settings'
$button.FlatStyle=[Windows.Forms.FlatStyle]::System
$button.Location=New-Object Drawing.Point(24,72)
$button.Size=New-Object Drawing.Size(120,35)
$form.Controls.AddRange(@($label,$button))
function SaveFixture([string]$name){
 $bmp=New-Object Drawing.Bitmap($form.ClientSize.Width,$form.ClientSize.Height)
 try{$form.DrawToBitmap($bmp,$form.ClientRectangle);$bmp.Save((Join-Path $Output ($name+'.png')),[Drawing.Imaging.ImageFormat]::Png)}finally{$bmp.Dispose()}
}
$form.Add_Shown({SaveFixture 'home';[IO.File]::WriteAllText((Join-Path $Output 'ready.txt'),$form.Handle.ToInt64().ToString())})
$button.Add_Click({
 if($label.Text -eq 'Home'){$label.Text='Settings';$button.Text='Back';SaveFixture 'settings';[IO.File]::WriteAllText((Join-Path $Output 'clicked.txt'),$label.Text)}
 else{$label.Text='Home';$button.Text='Settings';SaveFixture 'home-return';[IO.File]::WriteAllText((Join-Path $Output 'returned.txt'),$label.Text)}
})
$timer=New-Object Windows.Forms.Timer
$timer.Interval=30000
$timer.Add_Tick({$timer.Stop();$form.Close()})
$timer.Start()
try{[void]$form.ShowDialog()}finally{$timer.Dispose();$form.Dispose()}
