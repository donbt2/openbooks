package main

import (
	"fmt"
	"os"
	"path/filepath"
)

func main() {
	path := "/var/folders/wk/m6qw33sj32gbpw5qjdsrtt9c0000gn/T/openbooks/users.json"
	err := os.WriteFile(path, []byte("test"), 0644)
	if err != nil {
		fmt.Printf("Error writing file: %v\n", err)
	} else {
		fmt.Println("File written successfully.")
	}
}
