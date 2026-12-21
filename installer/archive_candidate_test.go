package main

import (
	"archive/zip"
	"os"
	"testing"
)

func TestCandidateArchiveNames(t *testing.T) {
	p := os.Getenv("KAPPADEX_TEST_ARCHIVE")
	if p == "" {
		t.Skip("no candidate archive")
	}
	z, e := zip.OpenReader(p)
	if e != nil {
		t.Fatal(e)
	}
	defer z.Close()
	for _, f := range z.File {
		if _, e := safeName(f.Name); e != nil {
			t.Errorf("%q: %v", f.Name, e)
		}
	}
}
