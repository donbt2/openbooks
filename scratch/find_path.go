package main

import (
	"fmt"
	"os"
	"path/filepath"
)

func main() {
	temp := os.TempDir()
	path := filepath.Join(temp, "openbooks", "users.json")
	fmt.Printf("Default target path: %s\n", path)
	
	// Check if the directory exists
	dir := filepath.Dir(path)
	if _, err := os.Stat(dir); err == nil {
		fmt.Printf("Directory %s exists.\n", dir)
		files, _ := os.ReadDir(dir)
		fmt.Println("Files in directory:")
		for _, f := range files {
			fmt.Printf("- %s\n", f.Name())
		}
	} else {
		fmt.Printf("Directory %s does not exist.\n", dir)
	}
}
