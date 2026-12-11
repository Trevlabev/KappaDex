// KappaDex local-checkout launcher. Windows x64; no Node/npm dependency.
package main

import (
 "archive/zip"
 "crypto/sha256"
 "encoding/hex"
 "encoding/json"
 "errors"
 "fmt"
 "io"
 "net/http"
 "os"
 "os/exec"
 "path/filepath"
 "strings"
 "syscall"
 "time"
 "unsafe"
)

const version = "45.6.2"
const digest = "0aa6bf239dec143cff672ff7e86ff8c1d4ff27b6539f604758d0607403905290"
const archiveBytes int64 = 158448164
const url = "https://github.com/electron/electron/releases/download/v"+version+"/electron-v"+version+"-win32-x64.zip"
var messageBox = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
func message(s string, flags uintptr) uintptr {
 text,_:=syscall.UTF16PtrFromString(s); title,_:=syscall.UTF16PtrFromString("KappaDex Studio")
 r,_,_:=messageBox.Call(0,uintptr(unsafe.Pointer(text)),uintptr(unsafe.Pointer(title)),flags|0x10000); return r
}
func regular(p string) bool { st,e:=os.Stat(p);return e==nil&&st.Mode().IsRegular()&&st.Size()>0 }
func ready(dir string) bool {
 b,e:=os.ReadFile(filepath.Join(dir,"kappadex-runtime.sha256"));return e==nil&&strings.TrimSpace(string(b))==digest&&regular(filepath.Join(dir,"electron.exe"))&&regular(filepath.Join(dir,"resources","default_app.asar"))&&regular(filepath.Join(dir,"icudtl.dat"))
}
func extract(archive,dir string) error {
 z,e:=zip.OpenReader(archive);if e!=nil{return e};defer z.Close()
 var total uint64
 for _,f:=range z.File {
  if strings.Contains(f.Name,"\\")||f.Mode()&os.ModeSymlink!=0||!filepath.IsLocal(filepath.FromSlash(f.Name)){return errors.New("Unsafe archive entry")}
  target:=filepath.Join(dir,filepath.FromSlash(f.Name));total+=f.UncompressedSize64;if total>800*1024*1024{return errors.New("Runtime archive exceeds size limit")}
  if f.FileInfo().IsDir(){if e=os.MkdirAll(target,0755);e!=nil{return e};continue}
  if !f.Mode().IsRegular(){return errors.New("Unexpected archive entry type")}
  if e=os.MkdirAll(filepath.Dir(target),0755);e!=nil{return e};in,e:=f.Open();if e!=nil{return e};out,e:=os.OpenFile(target,os.O_CREATE|os.O_EXCL|os.O_WRONLY,0644);if e!=nil{in.Close();return e}
  n,copyErr:=io.Copy(out,io.LimitReader(in,int64(f.UncompressedSize64)+1));closeErr:=out.Close();in.Close();if copyErr!=nil{return copyErr};if closeErr!=nil{return closeErr};if uint64(n)!=f.UncompressedSize64{return errors.New("Archive entry size mismatch")}
 };return nil
}
func install(dir string,dev bool) error {
 if ready(dir){return nil}
 extra:="";if !dev{extra="\n\nStudio will also prepare its recording engine if needed (198 MB, direct verified upstream download)."};if message("Prepare KappaDex Studio?\n\nDownload the verified desktop runtime (158 MB)."+extra+"\n\nNo Node.js, npm, OBS, or administrator access is required.",0x24|0x100)==7{return errors.New("Runtime download canceled")}
 if e:=os.MkdirAll(filepath.Dir(dir),0700);e!=nil{return e}
 stage,e:=os.MkdirTemp(filepath.Dir(dir),".download-");if e!=nil{return e};defer os.RemoveAll(stage)
 archive:=filepath.Join(stage,"runtime.zip");client:=http.Client{Timeout:5*time.Minute};r,e:=client.Get(url);if e!=nil{return e};defer r.Body.Close();if r.StatusCode!=200{return fmt.Errorf("Runtime download returned HTTP %d",r.StatusCode)}
 f,e:=os.OpenFile(archive,os.O_CREATE|os.O_EXCL|os.O_WRONLY,0600);if e!=nil{return e};h:=sha256.New();n,e:=io.Copy(io.MultiWriter(f,h),io.LimitReader(r.Body,archiveBytes+1));ce:=f.Close();if e!=nil{return e};if ce!=nil{return ce};if n!=archiveBytes||hex.EncodeToString(h.Sum(nil))!=digest{return errors.New("Electron runtime integrity verification failed; nothing installed")}
 unpack:=filepath.Join(stage,"runtime");if e=os.Mkdir(unpack,0700);e!=nil{return e};if e=extract(archive,unpack);e!=nil{return e};if e=os.WriteFile(filepath.Join(unpack,"kappadex-runtime.sha256"),[]byte(digest+"\n"),0600);e!=nil{return e};if !ready(unpack){return errors.New("Runtime incomplete")}
 if e=os.Rename(unpack,dir);e!=nil&&!ready(dir){return fmt.Errorf("Cannot install runtime at %s: %w",dir,e)};return nil
}
func run() error {
 exe,e:=os.Executable();if e!=nil{return e};root:=filepath.Dir(exe);desktop:=filepath.Join(root,"desktop");packageFile:=filepath.Join(desktop,"package.json")
 b,e:=os.ReadFile(packageFile);if e!=nil{return errors.New("Place this EXE in the root of your KappaDex repository, next to the desktop and standalone folders.")}
 var p struct{DevDependencies map[string]string `json:"devDependencies"`};if e=json.Unmarshal(b,&p);e!=nil{return e};if p.DevDependencies["electron"]!=version{return errors.New("Checkout requires a different Electron version. Download the matching launcher from the repository's latest Windows build.")}
 if !regular(filepath.Join(desktop,"main.cjs"))||!regular(filepath.Join(root,"standalone","server.mjs")){return errors.New("Repository checkout incomplete. Update or download the full repository.")}
 dev:=strings.Contains(strings.ToLower(filepath.Base(exe)),"-dev");for _,a:=range os.Args[1:]{if a=="--dev"{dev=true}}
 if dev {if _,e:=os.Stat(filepath.Join(root,".git"));e!=nil{return errors.New("Live development requires a Git clone, not a downloaded ZIP.")};if _,e:=exec.LookPath("git");e!=nil{return errors.New("Live development requires Git for Windows on PATH.")}}
 local:=os.Getenv("LOCALAPPDATA");if local==""{return errors.New("LOCALAPPDATA unavailable")};dir:=filepath.Join(local,"GreenKappa Labs","KappaDex Checkout Runtime","electron-"+version);first:=!ready(dir);if e=install(dir,dev);e!=nil{return e}
 args:=[]string{desktop};if dev{args=append(args,"--dev")}else if first{args=append(args,"--prepare-encoder")};smoke:=false;for _,arg:=range os.Args[1:]{if arg=="--startup-test"&&os.Getenv("KAPPADEX_STUDIO_TEST_MARKER")!=""{smoke=true;args=append(args,arg)}};cmd:=exec.Command(filepath.Join(dir,"electron.exe"),args...);cmd.Dir=desktop;cmd.Env=[]string{};for _,v:=range os.Environ(){if !strings.HasPrefix(strings.ToUpper(v),"ELECTRON_RUN_AS_NODE="){cmd.Env=append(cmd.Env,v)}};if smoke{return cmd.Run()};if e=cmd.Start();e!=nil{return e};return cmd.Process.Release()
}
func main(){if e:=run();e!=nil{if e.Error()!="Runtime download canceled"{message(e.Error(),0x10)};os.Exit(1)}}
