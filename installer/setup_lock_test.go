package main

import (
 "archive/zip"
 "bytes"
 "net"
 "os"
 "path/filepath"
 "strings"
 "testing"
)

func TestInstallationLock(t *testing.T){
 root:=t.TempDir();release,err:=lockInstallation(root);if err!=nil{t.Fatal(err)}
 if second,err:=lockInstallation(root);err==nil{second();release();t.Fatal("concurrent install allowed")};release()
 // A leftover sentinel is not a live lock.
 release,err=lockInstallation(root);if err!=nil{t.Fatal(err)};release()
}

func fixtureStudio(t *testing.T)*payload{
 t.Helper();var buf bytes.Buffer;w:=zip.NewWriter(&buf)
 for _,name:=range []string{"KappaDex Studio.exe","resources/app/main.cjs","resources/app/preload.cjs","resources/app/encoder.cjs","resources/app/mux.cjs","resources/app/native-output.cjs","resources/app/package.json","resources/standalone/server.mjs","resources/standalone/public/index.html","resources/sprite-library.js","icudtl.dat","resources.pak","LICENSE","LICENSES.chromium.html"}{f,err:=w.Create(name);if err!=nil{t.Fatal(err)};s:="fixture";if name=="resources/app/package.json"{s=`{"version":"`+version+`"}`};if _,err=f.Write([]byte(s));err!=nil{t.Fatal(err)}}
 if err:=w.Close();err!=nil{t.Fatal(err)};z,err:=zip.NewReader(bytes.NewReader(buf.Bytes()),int64(buf.Len()));if err!=nil{t.Fatal(err)};return &payload{app:z,appHash:appSHA}
}
func TestStudioInstallDoesNotTouchAdventure(t *testing.T){
 oldEdition,oldSHA:=edition,appSHA;edition,appSHA="studio",strings.Repeat("a",64);defer func(){edition,appSHA=oldEdition,oldSHA}()
 for _,kind:=range []string{"active-lock","malformed-lock","unavailable-data-path","absent-data"}{t.Run(kind,func(t *testing.T){
  base:=t.TempDir();root:=filepath.Join(base,"app");data:=filepath.Join(base,"data");library:=filepath.Join(data,"library-pack");var release func();var snapshot []byte
  switch kind{case "active-lock","malformed-lock":if err:=os.MkdirAll(library,0700);err!=nil{t.Fatal(err)};if err:=os.WriteFile(filepath.Join(data,"live.json"),[]byte("saved adventure"),0600);err!=nil{t.Fatal(err)};if err:=os.WriteFile(filepath.Join(library,"unrecognized.txt"),[]byte("private artwork"),0600);err!=nil{t.Fatal(err)};lock:=filepath.Join(data,".kappadex-writer.lock");if kind=="active-lock"{var err error;release,err=lockData(data);if err!=nil{t.Fatal(err)};defer release()}else{if err:=os.WriteFile(lock,[]byte("ambiguous lock"),0600);err!=nil{t.Fatal(err)}};var err error;snapshot,err=os.ReadFile(lock);if err!=nil{t.Fatal(err)}
  case "unavailable-data-path":if err:=os.WriteFile(data,[]byte("not a directory"),0600);err!=nil{t.Fatal(err)}}
  listener,err:=net.Listen("tcp","127.0.0.1:0");if err!=nil{t.Fatal(err)};defer listener.Close();t.Setenv("PORT",strings.Split(listener.Addr().String(),":")[1]);p:=fixtureStudio(t)
  target,status,err:=install(p,root,data,library,func(string){});if err!=nil{t.Fatal(err)};if err=checkApp(target);err!=nil{t.Fatal(err)};if !strings.Contains(status,"left untouched"){t.Fatal(status)};if _,_,err=install(p,root,data,library,func(string){});err!=nil{t.Fatal(err)}
  switch kind{case "active-lock","malformed-lock":b,err:=os.ReadFile(filepath.Join(data,".kappadex-writer.lock"));if err!=nil||!bytes.Equal(b,snapshot){t.Fatal("writer lock changed",err)};b,err=os.ReadFile(filepath.Join(data,"live.json"));if err!=nil||string(b)!="saved adventure"{t.Fatal("adventure changed",err)};b,err=os.ReadFile(filepath.Join(library,"unrecognized.txt"));if err!=nil||string(b)!="private artwork"{t.Fatal("artwork changed",err)}
  case "unavailable-data-path":b,err:=os.ReadFile(data);if err!=nil||string(b)!="not a directory"{t.Fatal("data changed",err)}
  case "absent-data":if _,err:=os.Stat(data);!os.IsNotExist(err){t.Fatal("app-only setup created data folder",err)}}
 })}
}
func TestPrivateArtworkInstallRetainsWriterGuard(t *testing.T){
 oldEdition,oldSHA:=edition,appSHA;edition,appSHA="studio",strings.Repeat("b",64);defer func(){edition,appSHA=oldEdition,oldSHA}()
 base:=t.TempDir();data:=filepath.Join(base,"data");root:=filepath.Join(base,"app");release,err:=lockData(data);if err!=nil{t.Fatal(err)};defer release();t.Setenv("PORT","1");p:=fixtureStudio(t);p.art=p.app
 if _,_,err=install(p,root,data,filepath.Join(data,"library-pack"),func(string){});err==nil||!strings.Contains(err.Error(),"adventure data is locked"){t.Fatal("private install bypassed writer guard",err)}
 if _,err=os.Stat(installTarget(root));!os.IsNotExist(err){t.Fatal("unexpected application extraction",err)}
}
