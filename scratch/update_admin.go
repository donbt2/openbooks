package main

import (
	"encoding/json"
	"fmt"
	"os"
)

type User struct {
	Username     string `json:"username"`
	PasswordHash string `json:"passwordHash"`
	CreatedAt    string `json:"createdAt"`
	IsAdmin      bool   `json:"isAdmin"`
}

func main() {
	path := os.ExpandEnv("$HOME/Downloads/users.json")
	data, err := os.ReadFile(path)
	if err != nil {
		fmt.Printf("Error reading file: %v\n", err)
		os.Exit(1)
	}

	var users []User
	if err := json.Unmarshal(data, &users); err != nil {
		fmt.Printf("Error unmarshaling JSON: %v\n", err)
		os.Exit(1)
	}

	found := false
	newHash := "$2a$10$IazgRHuLvCr6FJlGJzmEl.uE118mcXLtXWkQrMi/NmqfvVB4iqXXW" // Hash for Password123!

	for i := range users {
		if users[i].Username == "admin" {
			users[i].PasswordHash = newHash
			users[i].IsAdmin = true
			found = true
			fmt.Println("Updated existing admin user.")
			break
		}
	}

	if !found {
		fmt.Println("Admin user not found. Adding new admin user.")
		users = append(users, User{
			Username:     "admin",
			PasswordHash: newHash,
			CreatedAt:    "2026-04-18T12:51:59Z",
			IsAdmin:      true,
		})
	}

	newData, err := json.MarshalIndent(users, "", "  ")
	if err != nil {
		fmt.Printf("Error marshaling JSON: %v\n", err)
		os.Exit(1)
	}

	if err := os.WriteFile(path, newData, 0644); err != nil {
		fmt.Printf("Error writing file: %v\n", err)
		os.Exit(1)
	}

	fmt.Println("Successfully updated users.json at", path)
}
