//go:build !windows
package main
import "errors"
func studioWizard(root string)(setupOptions,bool,error){return setupOptions{},false,errors.New("Windows setup wizard requires Windows")}
