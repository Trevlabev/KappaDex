//go:build !windows

package main
import("fmt";"errors")
func confirm(s string)bool{fmt.Println(s);return false}
func message(t,s string,bad bool){fmt.Println(t,s)}
func progressWindow(s bool)(func(string),func()){return func(t string){if !s{fmt.Println(t)}},func(){}}
func makeShortcuts(root,target string,p *payload,desktopShortcut bool)error{return errors.New("Windows only")}
func removeShortcuts(root,target string)error{return nil}
func launch(target string)error{return errors.New("Windows only")}
