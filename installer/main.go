package main

import (
 "archive/zip"
 "crypto/rand"
 "crypto/sha256"
 "encoding/binary"
 "encoding/hex"
 "encoding/json"
 "errors"
 "flag"
 "fmt"
 "io"
 "net"
 "os"
 "path"
 "path/filepath"
 "strings"
 "time"
)
// The same-run CI packager injects these values into the executable. An unbound stub fails closed.
var version="1.0.0-rc.2"
var appSHA=""
var livingSHA=""
var edition="live"
func productName()string{if edition=="studio"{return "KappaDex Studio"};return "KappaDex Live"}
func validAppHash()bool{b,e:=hex.DecodeString(appSHA);return e==nil&&len(b)==32&&strings.ToLower(appSHA)==appSHA}
func installTarget(root string)string{return filepath.Join(root,"versions",version+"-"+appSHA[:12])}
const artSHA="cb5fe293b6cd99b4fce7f744202bd16a37be90204b918ee86969f33e6b6c6754"
const footerSize=128
type payload struct { file *os.File; app,art,living *zip.Reader; stub int64; appHash string }
func hashSection(s *io.SectionReader) (string,error){h:=sha256.New();_,e:=io.Copy(h,s);return hex.EncodeToString(h.Sum(nil)),e}
func openPayload(name string)(p *payload,err error){
 if !validAppHash(){return nil,errors.New("Setup stub is not bound to a verified application")}
 f,e:=os.Open(name);if e!=nil{return nil,e};defer func(){if err!=nil{f.Close()}}()
 st,e:=f.Stat();if e!=nil{return nil,e};if st.Size()<footerSize{return nil,errors.New("Incomplete setup file")}
 footer:=make([]byte,footerSize);if _,e=f.ReadAt(footer,st.Size()-footerSize);e!=nil{return nil,e}
 if string(footer[:8])!="KDSETUP2"{return nil,errors.New("Setup payload missing")}
 al,rl,ll:=binary.LittleEndian.Uint64(footer[8:16]),binary.LittleEndian.Uint64(footer[16:24]),binary.LittleEndian.Uint64(footer[24:32])
 if al==0||al>400_000_000||rl>200_000_000||ll>100_000_000||al+rl+ll+footerSize>=uint64(st.Size()){return nil,errors.New("Invalid setup sizes")}
 offset:=st.Size()-footerSize-int64(al+rl+ll)
 section:=io.NewSectionReader(f,offset,int64(al));a,e:=hashSection(section);if e!=nil||a!=appSHA||a!=hex.EncodeToString(footer[32:64]){return nil,errors.New("Application checksum mismatch")}
 az,e:=zip.NewReader(io.NewSectionReader(f,offset,int64(al)),int64(al));if e!=nil{return nil,e}
 p=&payload{file:f,app:az,stub:offset,appHash:a}
 if rl>0{section=io.NewSectionReader(f,offset+int64(al),int64(rl));r,e:=hashSection(section);if e!=nil||r!=artSHA||r!=hex.EncodeToString(footer[64:96]){return nil,errors.New("Artwork checksum mismatch")};p.art,e=zip.NewReader(section,int64(rl));if e!=nil{return nil,e}}
 if ll>0{section=io.NewSectionReader(f,offset+int64(al)+int64(rl),int64(ll));r,e:=hashSection(section);if e!=nil||r!=livingSHA||r!=hex.EncodeToString(footer[96:128]){return nil,errors.New("Living checksum mismatch")};p.living,e=zip.NewReader(section,int64(ll));if e!=nil{return nil,e}}
 return p,nil
}
func safeName(n string)(string,error){
 n=strings.TrimSuffix(n,"/")
 if n==""||path.Clean(n)!=n||strings.HasPrefix(n,"/")||strings.ContainsAny(n,"\\:<>\"|?*"){return "",errors.New("Unsafe archive path")}
 for _,s:=range strings.Split(n,"/"){u:=strings.ToUpper(strings.SplitN(s,".",2)[0]);reserved:=u=="CON"||u=="PRN"||u=="AUX"||u=="NUL"||(len(u)==4&&(strings.HasPrefix(u,"COM")||strings.HasPrefix(u,"LPT"))&&u[3]>='1'&&u[3]<='9');if s=="."||s==".."||strings.HasSuffix(s,".")||strings.HasSuffix(s," ")||reserved||strings.IndexFunc(s,func(r rune)bool{return r<32})>=0{return "",errors.New("Unsafe archive component")}}
 return n,nil
}
func extract(z *zip.Reader,dest,label string,progress func(string))error{
 if len(z.File)>30000{return errors.New("Archive file count exceeded")}
 seen:=map[string]bool{};var total uint64
 for _,f:=range z.File{n,e:=safeName(f.Name);if e!=nil{return e};k:=strings.ToLower(n);if seen[k]{return errors.New("Duplicate archive path")};seen[k]=true;if !f.FileInfo().IsDir()&&!f.Mode().IsRegular(){return errors.New("Unsupported archive entry")};if f.UncompressedSize64>350_000_000{return errors.New("Archive entry too large")};total+=f.UncompressedSize64;if total>800_000_000{return errors.New("Archive size exceeded")}}
 for i,f:=range z.File{if i%100==0{progress(fmt.Sprintf("%s (%d/%d files)",label,i,len(z.File)))};n,_:=safeName(f.Name);target:=filepath.Join(dest,filepath.FromSlash(n));if f.FileInfo().IsDir(){if e:=os.MkdirAll(target,0700);e!=nil{return e};continue};if e:=os.MkdirAll(filepath.Dir(target),0700);e!=nil{return e};r,e:=f.Open();if e!=nil{return e};w,e:=os.OpenFile(target,os.O_WRONLY|os.O_CREATE|os.O_EXCL,0600);if e!=nil{r.Close();return e};count,e:=io.Copy(w,io.LimitReader(r,int64(f.UncompressedSize64)+1));ce:=w.Close();r.Close();if e!=nil{return e};if ce!=nil{return ce};if count!=int64(f.UncompressedSize64){return errors.New("Archive size mismatch")}}
 progress(label+" — complete");return nil
}
func env(key,otherwise string)string{if v:=os.Getenv(key);v!=""{return v};return otherwise}
func paths()(root,data,library string,err error){home,e:=os.UserHomeDir();if e!=nil{return "","","",e};local:=env("LOCALAPPDATA",filepath.Join(home,".local","share"));root=filepath.Join(local,"GreenKappa Labs","KappaDex");data=env("KAPPADEX_DATA_DIR",filepath.Join(home,".kappadex-live"));library=env("KAPPADEX_LIBRARY_DIR",filepath.Join(data,"library-pack"));return root,data,library,nil}
func lockData(data string)(func(),error){return lockFolder(data,".kappadex-writer.lock","adventure data")}
func lockFolder(dir,name,label string)(func(),error){
 if e:=os.MkdirAll(dir,0700);e!=nil{return nil,fmt.Errorf("Cannot access KappaDex %s folder: %w",label,e)}
 file:=filepath.Join(dir,name);var token [16]byte;if _,e:=rand.Read(token[:]);e!=nil{return nil,e};id:=hex.EncodeToString(token[:]);f,e:=os.OpenFile(file,os.O_WRONLY|os.O_CREATE|os.O_EXCL,0600);if e!=nil{if os.IsExist(e){return nil,fmt.Errorf("KappaDex %s is locked. Close other KappaDex sessions or setup windows and retry. Existing locks are preserved.",label)};return nil,fmt.Errorf("Cannot create KappaDex %s lock: %w",label,e)}
 b,_:=json.Marshal(map[string]any{"pid":os.Getpid(),"token":id,"startedAt":time.Now().UTC()});_,e=f.Write(b);ce:=f.Close();if e!=nil||ce!=nil{os.Remove(file);return nil,errors.New("Could not save data lock")}
 return func(){var v struct{Token string};b,e:=os.ReadFile(file);if e==nil&&json.Unmarshal(b,&v)==nil&&v.Token==id{os.Remove(file)}},nil
}
func exists(p string)(bool,error){_,e:=os.Lstat(p);if os.IsNotExist(e){return false,nil};return e==nil,e}
func checkApp(d string)error{if edition=="studio"{b,e:=os.ReadFile(filepath.Join(d,"resources","app","package.json"));var v struct{Version string};if e!=nil||json.Unmarshal(b,&v)!=nil||v.Version!=version{return errors.New("Studio version mismatch")};for _,n:=range []string{"KappaDex Studio.exe","resources/app/main.cjs","resources/app/preload.cjs","resources/app/encoder.cjs","resources/app/mux.cjs","resources/app/native-output.cjs","resources/standalone/server.mjs","resources/standalone/public/index.html","resources/sprite-library.js","icudtl.dat","resources.pak","LICENSE","LICENSES.chromium.html"}{st,e:=os.Stat(filepath.Join(d,filepath.FromSlash(n)));if e!=nil||!st.Mode().IsRegular()||st.Size()==0{return errors.New("Studio file missing: "+n)}};return nil};b,e:=os.ReadFile(filepath.Join(d,"standalone","package.json"));var v struct{Version string};if e!=nil||json.Unmarshal(b,&v)!=nil||v.Version!=version{return errors.New("Application version mismatch")};for _,n:=range []string{"runtime/node.exe","runtime/LICENSE","standalone/server.mjs","standalone/launcher.mjs","standalone/public/index.html","sprite-library.js"}{s,e:=os.Stat(filepath.Join(d,filepath.FromSlash(n)));if e!=nil||!s.Mode().IsRegular()||s.Size()==0{return errors.New("Required application file missing: "+n)}};return nil}
func checkLibrary(d string)error{b,e:=os.ReadFile(filepath.Join(d,"catalog.json"));var v struct{Schema int;Species []json.RawMessage;Sprites []json.RawMessage};if e!=nil||json.Unmarshal(b,&v)!=nil||v.Schema!=1||len(v.Species)==0||len(v.Sprites)==0{return errors.New("Existing artwork folder is not a valid library. Back it up and move it aside before installing. Nothing was overwritten.")};return nil}
func install(p *payload,root,data,library string,progress func(string))(string,string,error){
 // Studio application-only installation never writes to adventure data or artwork.
 // Serialize installers separately; the runtime still acquires its writer lock before opening data.
 appOnly:=edition=="studio"&&p.art==nil
 unlockSetup,e:=lockInstallation(root);if e!=nil{return "","",e};defer unlockSetup()
 if !appOnly{
  // Old application versions do not share the writer-lock protocol. Reject a listening server as well.
  port:=env("PORT","4180");if c,e:=net.DialTimeout("tcp","127.0.0.1:"+port,300*time.Millisecond);e==nil{c.Close();return "","",errors.New("Close KappaDex or the application using its local port before installing artwork or legacy Live")}
  unlock,e:=lockData(data);if e!=nil{return "","",e};defer unlock()
 }
 versions:=filepath.Join(root,"versions");if e=os.MkdirAll(versions,0700);e!=nil{return "","",e}
 target:=installTarget(root);have,e:=exists(target);if e!=nil{return "","",e};var appStage,artStage string
 if have{b,e:=os.ReadFile(filepath.Join(target,".kappadex-installed"));if e!=nil||string(b)!=p.appHash{return "","",errors.New("Installation folder already exists and is not this verified build. Nothing overwritten.")};if e=checkApp(target);e!=nil{return "","",e}}else{appStage,e=os.MkdirTemp(versions,".setup-");if e!=nil{return "","",e};defer os.RemoveAll(appStage);if e=extract(p.app,appStage,"Installing application",progress);e!=nil{return "","",e};if e=checkApp(appStage);e!=nil{return "","",e};if e=os.WriteFile(filepath.Join(appStage,".kappadex-installed"),[]byte(p.appHash),0600);e!=nil{return "","",e}}
 artStatus:="No artwork bundled."
 if appOnly{artStatus="Application installed. Adventure data and artwork left untouched."}else{
 already,e:=exists(library);if e!=nil{return "","",e};if already{if e=checkLibrary(library);e!=nil{return "","",e};artStatus="Existing artwork library preserved."}else if p.art!=nil{if e=os.MkdirAll(filepath.Dir(library),0700);e!=nil{return "","",e};artStage,e=os.MkdirTemp(filepath.Dir(library),".artwork-");if e!=nil{return "","",e};defer os.RemoveAll(artStage);if e=extract(p.art,artStage,"Installing Pokémon artwork",progress);e!=nil{return "","",e};if e=checkLibrary(artStage);e!=nil{return "","",e};artStatus="Included Pokémon artwork installed."}
 }
 if p.living!=nil { base:=target;if appStage!=""{base=appStage};base=filepath.Join(base,"resources","standalone");living:=filepath.Join(base,"living-assets");if present,e:=exists(living);e!=nil{return "","",e}else if !present {if e=os.MkdirAll(filepath.Dir(living),0700);e!=nil{return "","",e};if e=extract(p.living,base,"Installing private Living media",progress);e!=nil{return "","",e}} }
 if appStage!=""{if yes,e:=exists(target);yes||e!=nil{return "","",errors.New("Install destination changed")};if e=os.Rename(appStage,target);e!=nil{return "","",e}}
 if artStage!=""{if yes,e:=exists(library);yes||e!=nil{if appStage!=""{os.RemoveAll(target)};return "","",errors.New("Artwork destination changed")};if e=os.Rename(artStage,library);e!=nil{if appStage!=""{os.RemoveAll(target)};return "","",e}}
 return target,artStatus,nil
}
type setupOptions struct {Root string; Desktop bool; Launch bool}
func validateInstallRoot(root,data,library string)(string,error){
 if !filepath.IsAbs(root){return "",errors.New("Choose an absolute installation folder.")}
 root=filepath.Clean(root)
 if filepath.Dir(root)==root{return "",errors.New("Choose a dedicated KappaDex folder, not a drive root.")}
 for _,dir:=range []string{data,library}{
  rel,e:=filepath.Rel(root,dir);if e==nil&&(rel=="."||rel!=".."&&!strings.HasPrefix(rel,".."+string(filepath.Separator))){return "",errors.New("Installation folder cannot contain adventure data or the artwork library.")}
  rel,e=filepath.Rel(dir,root);if e==nil&&(rel=="."||rel!=".."&&!strings.HasPrefix(rel,".."+string(filepath.Separator))){return "",errors.New("Installation folder must be separate from adventure data and artwork.")}
 }
 return root,nil
}
func main(){
 silent:=flag.Bool("silent",false,"Install without dialogs or launch");verify:=flag.Bool("verify-only",false,"Verify payload without changes");noShortcuts:=flag.Bool("no-shortcuts",false,"Skip Windows shortcuts");noLaunch:=flag.Bool("no-launch",false,"Skip launching");uninstall:=flag.Bool("uninstall",false,"Remove application, keep data");customRoot:=flag.String("install-root","","Managed installation root");flag.Parse()
 fail:=func(e error){if !*silent{message("KappaDex Setup",e.Error(),true)};fmt.Fprintln(os.Stderr,e);os.Exit(1)}
 root,data,lib,e:=paths();if e!=nil{fail(e)};if *customRoot!=""{root,e=validateInstallRoot(*customRoot,data,lib);if e!=nil{fail(e)}}
 if !validAppHash(){fail(errors.New("Setup stub is not bound to a verified application"))}
 if *uninstall{if !*silent&&!confirm("Remove "+productName()+"? Your artwork, adventures and backups will remain."){return};unlockSetup,e:=lockInstallation(root);if e!=nil{fail(e)};unlock,e:=lockData(data);if e!=nil{unlockSetup();fail(e)};target:=installTarget(root);b,e:=os.ReadFile(filepath.Join(target,".kappadex-installed"));if e!=nil||string(b)!=appSHA{unlock();unlockSetup();fail(errors.New("No matching managed application found"))};if e=removeShortcuts(root,target);e==nil{e=os.RemoveAll(target)};unlock();unlockSetup();if e!=nil{fail(e)};if !*silent{message("KappaDex Setup","Application removed. Your projects and artwork were preserved.",false)};return}
 exe,e:=os.Executable();if e!=nil{fail(e)};p,e:=openPayload(exe);if e!=nil{fail(e)};defer p.file.Close()
 if *verify{fmt.Println("Application payload verified; artwork included:",p.art!=nil);return}
 art:="No artwork included in this edition.";if p.art!=nil{art="Includes the local Pokémon artwork library."}
 setupDetails:="\nNo administrator access or separate runtime installation required.\nExisting adventures and artwork will be preserved.";if edition=="studio"&&!*noLaunch{setupDetails+="\n\nStudio will open automatically and, if necessary, download its verified recording engine (198 MB) directly from the upstream provider. Internet access is needed for that one-time setup."};desktopShortcut:=true
 if !*silent&&edition=="studio"{opts,ok,wizardErr:=studioWizard(root);if wizardErr!=nil{fail(wizardErr)};if !ok{return};root,e=validateInstallRoot(opts.Root,data,lib);if e!=nil{fail(e)};desktopShortcut=opts.Desktop;if !opts.Launch{*noLaunch=true}
 }else if !*silent&&!confirm("Install "+productName()+" "+version+"?\n\n"+art+setupDetails){return}
 progress,closeProgress:=progressWindow(*silent);target,status,e:=install(p,root,data,lib,progress);closeProgress();if e!=nil{fail(e)}
 var warning string
 if !*noShortcuts{if e=makeShortcuts(root,target,p,desktopShortcut);e!=nil{warning="\n\nShortcuts could not be completed. Open the installed application in:\n"+target}}
 if !*silent{if edition=="studio"&&!*noLaunch{if warning!=""{message("KappaDex Setup","Installed successfully."+warning,false)};if e=launch(target);e!=nil{fail(e)}}else if !*noLaunch&&confirm("Installation complete.\n"+status+warning+"\n\nOpen KappaDex now?"){if e=launch(target);e!=nil{fail(e)}}else{message("KappaDex Setup","Installed successfully.\n"+status+warning,false)}}
 fmt.Println("Installed:",target,status)
}
