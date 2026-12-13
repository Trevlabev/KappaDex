//go:build !windows

package main

import (
 "fmt"
 "os"
 "path/filepath"
 "syscall"
)

// OS-owned exclusive lock; a crash releases it. The empty sentinel remains.
func lockInstallation(root string)(func(),error){
 if err:=os.MkdirAll(root,0700);err!=nil{return nil,fmt.Errorf("Cannot access KappaDex installation folder: %w",err)}
 f,err:=os.OpenFile(filepath.Join(root,".kappadex-install.lock"),os.O_RDWR|os.O_CREATE,0600);if err!=nil{return nil,err}
 if err=syscall.Flock(int(f.Fd()),syscall.LOCK_EX|syscall.LOCK_NB);err!=nil{f.Close();return nil,fmt.Errorf("Cannot acquire KappaDex installation access (close other setup windows): %w",err)}
 return func(){_ = f.Close()},nil
}
