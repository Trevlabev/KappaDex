package main

import (
 "fmt"
 "os"
 "path/filepath"
 "syscall"
)

// OS-owned exclusive handle; a crash releases it. The empty sentinel remains.
func lockInstallation(root string)(func(),error){
 if err:=os.MkdirAll(root,0700);err!=nil{return nil,fmt.Errorf("Cannot access KappaDex installation folder: %w",err)}
 name,err:=syscall.UTF16PtrFromString(filepath.Join(root,".kappadex-install.lock"));if err!=nil{return nil,err}
 h,err:=syscall.CreateFile(name,syscall.GENERIC_READ|syscall.GENERIC_WRITE,0,nil,syscall.OPEN_ALWAYS,syscall.FILE_ATTRIBUTE_NORMAL,0)
 if err!=nil{return nil,fmt.Errorf("Cannot acquire KappaDex installation access (close other setup windows): %w",err)}
 return func(){_ = syscall.CloseHandle(h)},nil
}
