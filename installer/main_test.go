package main
import("archive/zip";"bytes";"os";"path/filepath";"testing")
func TestUnsafeNames(t *testing.T){for _,x:=range []string{"../a","/a","a/../b","C:/a","a\\b","a:evil","a/CON.txt","trailing. ","a//b"}{if _,e:=safeName(x);e==nil{t.Errorf("accepted %q",x)}};if _,e:=safeName("library/battle/pikachu/0/front-normal.png");e!=nil{t.Fatal(e)}}
func TestExtraction(t *testing.T){var b bytes.Buffer;w:=zip.NewWriter(&b);for _,n:=range []string{"a/b.txt","a/c.txt"}{f,_:=w.Create(n);f.Write([]byte("ok"))};w.Close();r,e:=zip.NewReader(bytes.NewReader(b.Bytes()),int64(b.Len()));if e!=nil{t.Fatal(e)};d:=t.TempDir();if e=extract(r,d,"test",func(string){});e!=nil{t.Fatal(e)};if v,e:=os.ReadFile(filepath.Join(d,"a","b.txt"));e!=nil||string(v)!="ok"{t.Fatal("missing extraction",e)};if e=extract(r,d,"test",func(string){});e==nil{t.Fatal("overwrote existing file")}}
func TestLock(t *testing.T){d:=t.TempDir();release,e:=lockData(d);if e!=nil{t.Fatal(e)};if _,e=lockData(d);e==nil{t.Fatal("second lock allowed")};release();release,e=lockData(d);if e!=nil{t.Fatal(e)};release()}

func TestValidateInstallRootSeparatesData(t *testing.T) {
 base:=t.TempDir()
 data:=filepath.Join(base,"data")
 library:=filepath.Join(data,"library")
 root:=filepath.Join(base,"app")
 if _,err:=validateInstallRoot(root,data,library);err!=nil{t.Fatal(err)}
 for _,bad:=range []string{"relative",base,data,library,filepath.Join(data,"app")} {
  if _,err:=validateInstallRoot(bad,data,library);err==nil {t.Fatalf("accepted unsafe root %q",bad)}
 }
}
