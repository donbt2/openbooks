package server

import (
	"context"
	"embed"
	"encoding/json"
	"fmt"
	"github.com/evan-buss/openbooks/irc"
	"io/fs"
	"log"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

//go:embed app/dist
var reactClient embed.FS

func (server *server) registerRoutes() *chi.Mux {
	router := chi.NewRouter()
	router.Handle("/*", server.staticFilesHandler("app/dist"))

	// Public auth routes
	router.Get("/api/auth/status", server.authStatusHandler())
	router.Post("/api/register", server.registerHandler())
	router.Post("/api/login", server.loginHandler())
	router.Post("/api/logout", server.logoutHandler())

	// Protected routes — require valid JWT
	router.Group(func(r chi.Router) {
		r.Use(server.requireAuth)
		r.Get("/api/me", server.meHandler())
		r.Get("/ws", server.serveWs())
		r.Get("/stats", server.statsHandler())
		r.Get("/servers", server.serverListHandler())
		r.Get("/library", server.getAllBooksHandler())
		r.Delete("/library/{fileName}", server.deleteBooksHandler())
		r.Get("/library/*", server.getBookHandler())

		// Admin routes
		r.Group(func(admin chi.Router) {
			admin.Use(server.requireAdmin)
			admin.Get("/api/admin/users", server.listUsersHandler())
			admin.Post("/api/admin/users/reset-password", server.resetPasswordHandler())
			admin.Post("/api/admin/users/toggle-admin", server.toggleAdminHandler())
			admin.Delete("/api/admin/users", server.resetAllUsersHandler())

			// System Management
			admin.Get("/api/admin/system/metrics", server.systemMetricsHandler())
			admin.Post("/api/admin/system/restart", server.restartHandler())
			admin.Post("/api/admin/system/shutdown", server.shutdownHandler())
		})
	})

	return router
}

// serveWs handles websocket requests from the peer.
func (server *server) serveWs() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		username := getUsernameFromCtx(r.Context())
		if username == "" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		userId := uuid.New()
		server.mu.RLock()
		_, alreadyConnected := server.clientByUsername(username)
		server.mu.RUnlock()

		// Don't connect if the same user tries to connect again
		if alreadyConnected {
			w.WriteHeader(http.StatusBadRequest)
			return
		}

		upgrader := websocket.Upgrader{
			ReadBufferSize:  1024,
			WriteBufferSize: 1024,
			CheckOrigin:     func(r *http.Request) bool { return true },
		}
		conn, err := upgrader.Upgrade(w, r, nil)
		if err != nil {
			server.log.Println(err)
			return
		}

		ctx, cancel := context.WithCancel(context.Background())

		client := &Client{
			conn: conn,
			send: make(chan interface{}, 128),
			uuid: userId,
			irc:  irc.New(username, server.config.UserAgent),
			log:  log.New(os.Stdout, fmt.Sprintf("CLIENT (%s): ", username), log.LstdFlags|log.Lmsgprefix),
			ctx:    ctx,
			cancel: cancel,
		}

		server.log.Printf("Client connected from %s (user: %s)\n", conn.RemoteAddr().String(), username)
		client.log.Println("New client created.")

		server.register <- client

		go server.writePump(client)
		go server.readPump(client)
	}
}

// clientByUsername checks if a client with the given username already exists.
// The caller should hold the server.mu lock if calling this within a loop.
func (server *server) clientByUsername(username string) (*Client, bool) {
	for _, client := range server.clients {
		if client.irc.Username == username {
			return client, true
		}
	}
	return nil, false
}

func (server *server) authStatusHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		initialized := server.userStore.HasUsers()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]bool{"initialized": initialized})
	}
}

// --- Auth Handlers ---

type authRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type authResponse struct {
	Username string `json:"username"`
	IsAdmin  bool   `json:"isAdmin"`
	Message  string `json:"message,omitempty"`
}

func (server *server) registerHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req authRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid request body"}`, http.StatusBadRequest)
			return
		}

		isFirstUser := !server.userStore.HasUsers()

		// Requirement: First user must be 'admin'
		if isFirstUser && req.Username != "admin" {
			http.Error(w, `{"error":"The first user must be 'admin'"}`, http.StatusBadRequest)
			return
		}

		if len(req.Username) < 3 {
			http.Error(w, `{"error":"Username must be at least 3 characters"}`, http.StatusBadRequest)
			return
		}

		// Password Complexity Validation
		var minLen int
		var requireSymbol bool

		if isFirstUser {
			minLen = 10
			requireSymbol = true
		} else {
			minLen = 8
			requireSymbol = false
		}

		if err := validatePassword(req.Password, minLen, requireSymbol); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"%s"}`, err.Error()), http.StatusBadRequest)
			return
		}

		if err := server.userStore.CreateUser(req.Username, req.Password); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"%s"}`, err.Error()), http.StatusConflict)
			return
		}

		server.log.Printf("New user registered: %s\n", req.Username)

		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		json.NewEncoder(w).Encode(authResponse{
			Username: req.Username,
			Message:  "Registration successful",
		})
	}
}

func (server *server) loginHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req authRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid request body"}`, http.StatusBadRequest)
			return
		}

		user, err := server.userStore.Authenticate(req.Username, req.Password)
		if err != nil {
			http.Error(w, `{"error":"Invalid credentials"}`, http.StatusUnauthorized)
			return
		}

		tokenStr, err := generateToken(user.Username, server.config.JWTSecret, 7*24*time.Hour)
		if err != nil {
			server.log.Printf("Error generating token: %v\n", err)
			http.Error(w, `{"error":"Internal server error"}`, http.StatusInternalServerError)
			return
		}

		http.SetCookie(w, &http.Cookie{
			Name:     tokenCookieName,
			Value:    tokenStr,
			HttpOnly: true,
			Secure:   false,
			SameSite: http.SameSiteStrictMode,
			Path:     "/",
			Expires:  time.Now().Add(7 * 24 * time.Hour),
		})

		server.log.Printf("User logged in: %s\n", user.Username)

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(authResponse{
			Username: user.Username,
			IsAdmin:  user.IsAdmin || user.Username == "admin",
		})
	}
}

func (server *server) logoutHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		http.SetCookie(w, &http.Cookie{
			Name:     tokenCookieName,
			Value:    "",
			HttpOnly: true,
			Secure:   false,
			SameSite: http.SameSiteStrictMode,
			Path:     "/",
			MaxAge:   -1,
		})

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"message": "Logged out"})
	}
}

func (server *server) meHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		username := getUsernameFromCtx(r.Context())
		user, _ := server.userStore.GetUser(username)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(authResponse{
			Username: username,
			IsAdmin:  user.IsAdmin || username == "admin",
		})
	}
}

func (server *server) staticFilesHandler(assetPath string) http.Handler {
	// update the embedded file system's tree so that index.html is at the root
	app, err := fs.Sub(reactClient, assetPath)
	if err != nil {
		server.log.Println(err)
	}

	// strip the predefined base path and serve the static file
	return http.StripPrefix(server.config.Basepath, http.FileServer(http.FS(app)))
}

func (server *server) statsHandler() http.HandlerFunc {
	type statsReponse struct {
		UUID string `json:"uuid"`
		IP   string `json:"ip"`
		Name string `json:"name"`
	}

	return func(w http.ResponseWriter, r *http.Request) {
		server.mu.RLock()
		defer server.mu.RUnlock()
		result := make([]statsReponse, 0, len(server.clients))

		for _, client := range server.clients {
			details := statsReponse{
				UUID: client.uuid.String(),
				Name: client.irc.Username,
				IP:   client.conn.RemoteAddr().String(),
			}

			result = append(result, details)
		}

		json.NewEncoder(w).Encode(result)
	}
}

func (server *server) serverListHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(server.repository.servers)
	}
}

func (server *server) getAllBooksHandler() http.HandlerFunc {
	type download struct {
		Name         string    `json:"name"`
		DownloadLink string    `json:"downloadLink"`
		Time         time.Time `json:"time"`
	}

	return func(w http.ResponseWriter, r *http.Request) {
		if !server.config.Persist {
			w.WriteHeader(http.StatusNotFound)
			return
		}

		username := getUsernameFromCtx(r.Context())
		libraryDir := filepath.Join(server.config.DownloadDir, "books", username)
		books, err := os.ReadDir(libraryDir)
		if err != nil {
			if os.IsNotExist(err) {
				books = []os.DirEntry{}
			} else {
				server.log.Printf("Unable to list books for user %s. %s\n", username, err)
			}
		}

		output := make([]download, 0)
		for _, book := range books {
			if book.IsDir() || strings.HasPrefix(book.Name(), ".") || filepath.Ext(book.Name()) == ".temp" {
				continue
			}

			info, err := book.Info()
			if err != nil {
				server.log.Println(err)
			}

			dl := download{
				Name:         book.Name(),
				DownloadLink: path.Join("library", book.Name()),
				Time:         info.ModTime(),
			}

			output = append(output, dl)
		}

		w.Header().Add("Content-Type", "application/json")
		json.NewEncoder(w).Encode(output)
	}
}

func (server *server) getBookHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		username := getUsernameFromCtx(r.Context())
		_, fileName := path.Split(r.URL.Path)
		bookPath := filepath.Join(server.config.DownloadDir, "books", username, fileName)

		http.ServeFile(w, r, bookPath)

		if !server.config.Persist {
			err := os.Remove(bookPath)
			if err != nil {
				server.log.Printf("Error when deleting book file. %s", err)
			}
		}
	}
}

func (server *server) deleteBooksHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		fileName, err := url.PathUnescape(chi.URLParam(r, "fileName"))
		if err != nil {
			server.log.Printf("Error unescaping path: %s\n", err)
			w.WriteHeader(http.StatusInternalServerError)
		}

		username := getUsernameFromCtx(r.Context())
		err = os.Remove(filepath.Join(server.config.DownloadDir, "books", username, fileName))
		if err != nil {
			server.log.Printf("Error deleting book file for user %s: %s\n", username, err)
			w.WriteHeader(http.StatusInternalServerError)
		}
	}
}

func (server *server) listUsersHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		users := server.userStore.ListUsers()
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(users)
	}
}

func (server *server) resetPasswordHandler() http.HandlerFunc {
	type resetRequest struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	return func(w http.ResponseWriter, r *http.Request) {
		var req resetRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid request body"}`, http.StatusBadRequest)
			return
		}

		if err := server.userStore.UpdatePassword(req.Username, req.Password); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"%s"}`, err.Error()), http.StatusInternalServerError)
			return
		}

		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Password reset successful"})
	}
}

func (server *server) toggleAdminHandler() http.HandlerFunc {
	type toggleRequest struct {
		Username string `json:"username"`
	}
	return func(w http.ResponseWriter, r *http.Request) {
		var req toggleRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, `{"error":"Invalid request body"}`, http.StatusBadRequest)
			return
		}

		if err := server.userStore.ToggleAdmin(req.Username); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"%s"}`, err.Error()), http.StatusInternalServerError)
			return
		}

		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Admin status toggled successfully"})
	}
}

func (server *server) resetAllUsersHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if err := server.userStore.Reset(); err != nil {
			http.Error(w, fmt.Sprintf(`{"error":"%s"}`, err.Error()), http.StatusInternalServerError)
			return
		}

		server.log.Println("ADMIN: All users have been wiped from the system.")

		// Logout the current admin since they no longer exist
		http.SetCookie(w, &http.Cookie{
			Name:     tokenCookieName,
			Value:    "",
			HttpOnly: true,
			Secure:   false,
			SameSite: http.SameSiteStrictMode,
			Path:     "/",
			MaxAge:   -1,
		})

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"message": "System reset successful. All users deleted."})
	}
}

func validatePassword(password string, minLen int, requireSymbol bool) error {
	if len(password) < minLen {
		return fmt.Errorf("password must be at least %d characters", minLen)
	}

	var (
		hasUpper  bool
		hasLower  bool
		hasNumber bool
		hasSymbol bool
	)

	for _, char := range password {
		switch {
		case 'A' <= char && char <= 'Z':
			hasUpper = true
		case 'a' <= char && char <= 'z':
			hasLower = true
		case '0' <= char && char <= '9':
			hasNumber = true
		case strings.ContainsRune("!@#$%^&*()_+-=[]{}|;':\",./<>?", char):
			hasSymbol = true
		}
	}

	if !hasUpper {
		return fmt.Errorf("password must contain at least one uppercase letter")
	}
	if !hasLower {
		return fmt.Errorf("password must contain at least one lowercase letter")
	}
	if !hasNumber {
		return fmt.Errorf("password must contain at least one number")
	}
	if requireSymbol && !hasSymbol {
		return fmt.Errorf("password must contain at least one symbol (!@#$%^&*...)")
	}

	return nil
}
