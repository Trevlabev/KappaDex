//go:build windows

package main

import (
 _ "embed"
 "encoding/json"
 "fmt"
 "os"
 "os/exec"
 "path/filepath"
 "syscall"
)

// Branded conventional per-user wizard. Windows' built-in WinForms runtime is
// used only internally; the operator runs one Setup.exe, not a script.
//go:embed wizard-field.png
var wizardArtwork []byte

func studioWizard(root string)(setupOptions,bool,error){
 dir,e:=os.MkdirTemp("","kd-setup-wizard-");if e!=nil{return setupOptions{},false,e};defer os.RemoveAll(dir)
 art:=filepath.Join(dir,"field.png");if e=os.WriteFile(art,wizardArtwork,0600);e!=nil{return setupOptions{},false,e}
 const script=`$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$f=New-Object Windows.Forms.Form
$f.Text='KappaDex Studio Setup | GreenKappa Labs'
$f.ClientSize=New-Object Drawing.Size(680,440)
$f.StartPosition='CenterScreen';$f.FormBorderStyle='FixedDialog';$f.MaximizeBox=$false;$f.MinimizeBox=$false
$f.BackColor=[Drawing.Color]::FromArgb(244,243,223)
$f.Font=New-Object Drawing.Font('Segoe UI',10)
function Label($text,$x,$y,$w,$h,$size,$bold=$false){$l=New-Object Windows.Forms.Label;$l.Text=$text;$l.SetBounds($x,$y,$w,$h);$l.ForeColor=[Drawing.Color]::FromArgb(31,60,51);$l.Font=New-Object Drawing.Font('Segoe UI',$size, $(if($bold){[Drawing.FontStyle]::Bold}else{[Drawing.FontStyle]::Regular}));$f.Controls.Add($l);return $l}
$pic=New-Object Windows.Forms.PictureBox;$pic.SetBounds(12,55,220,230);$pic.SizeMode='Zoom';$pic.Image=[Drawing.Image]::FromFile($env:KD_WIZARD_ART);$f.Controls.Add($pic)
$null=Label 'GREENKAPPA LABS' 22 16 220 28 11 $true
$null=Label 'Welcome to KappaDex Studio' 244 20 416 46 19 $true
$null=Label ('Install or upgrade the integrated creator environment. Your adventures, artwork and backups remain untouched. Version '+$env:KD_VERSION) 244 76 414 76 10
$null=Label 'Installation directory' 244 158 400 26 11 $true
$path=New-Object Windows.Forms.TextBox;$path.SetBounds(244,188,328,27);$path.Text=$env:KD_ROOT
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\GreenKappaLabs.KappaDexStudio'
if(Test-Path $key){$old=(Get-ItemProperty $key).InstallLocation;if($old -and (Split-Path (Split-Path $old) -Leaf) -eq 'versions'){$path.Text=Split-Path (Split-Path $old)}}
$f.Controls.Add($path)
$browse=New-Object Windows.Forms.Button;$browse.Text='Browse…';$browse.SetBounds(579,185,84,30);$f.Controls.Add($browse)
$browse.Add_Click({$d=New-Object Windows.Forms.FolderBrowserDialog;$d.Description='Choose the KappaDex installation directory';$d.SelectedPath=$path.Text;if($d.ShowDialog() -eq 'OK'){$path.Text=$d.SelectedPath};$d.Dispose()})
$desktop=New-Object Windows.Forms.CheckBox;$desktop.Text='Create a desktop shortcut';$desktop.Checked=$true;$desktop.SetBounds(244,230,410,30);$f.Controls.Add($desktop)
$launch=New-Object Windows.Forms.CheckBox;$launch.Text='Launch KappaDex Studio when finished';$launch.Checked=$true;$launch.SetBounds(244,263,410,30);$f.Controls.Add($launch)
$null=Label 'Start Menu and Installed Apps registration are included. The recording encoder may require its existing verified upstream download.' 244 305 408 70 10
$install=New-Object Windows.Forms.Button;$install.Text='Install';$install.SetBounds(476,389,90,34);$install.BackColor=[Drawing.Color]::FromArgb(208,233,214);$f.Controls.Add($install)
$cancel=New-Object Windows.Forms.Button;$cancel.Text='Cancel';$cancel.SetBounds(573,389,90,34);$cancel.DialogResult='Cancel';$f.Controls.Add($cancel);$f.CancelButton=$cancel;$f.AcceptButton=$install
$install.Add_Click({try{if(-not [IO.Path]::IsPathRooted($path.Text)){throw 'Select an absolute installation directory.'};$f.DialogResult='OK';$f.Close()}catch{[Windows.Forms.MessageBox]::Show($_.Exception.Message,'KappaDex Setup')}})
if($f.ShowDialog() -eq 'OK'){@{Root=$path.Text;Desktop=$desktop.Checked;Launch=$launch.Checked}|ConvertTo-Json -Compress}
$pic.Image.Dispose();$f.Dispose()`
 exe:=filepath.Join(os.Getenv("SystemRoot"),"System32","WindowsPowerShell","v1.0","powershell.exe")
 cmd:=exec.Command(exe,"-NoProfile","-NonInteractive","-STA","-Command",script)
 cmd.Env=append(os.Environ(),"KD_ROOT="+root,"KD_WIZARD_ART="+art,"KD_VERSION="+version);cmd.SysProcAttr=&syscall.SysProcAttr{HideWindow:true}
 b,e:=cmd.Output();if e!=nil{return setupOptions{},false,fmt.Errorf("Could not open KappaDex setup wizard: %w",e)}
 if len(b)==0{return setupOptions{},false,nil};var opts setupOptions;if e=json.Unmarshal(b,&opts);e!=nil{return setupOptions{},false,e};return opts,true,nil
}
