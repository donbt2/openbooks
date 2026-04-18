package server

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"sync"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
	"github.com/rs/cors"
)

type server struct {
	// Shared app configuration
	config *Config

	// Shared data
	repository *Repository

	// Registered clients.
	clients map[uuid.UUID]*Client

	// Register requests from the clients.
	register chan *Client

	// Unregister requests from clients.
	unregister chan *Client

	// User authentication store
	userStore *UserStore

	log *log.Logger
	mu  sync.RWMutex

	startTime time.Time
}

// Config contains settings for server
type Config struct {
	Log                     bool
	Port                    string
	UserName                string
	Persist                 bool
	DownloadDir             string
	Basepath                string
	Server                  string
	EnableTLS               bool
	SearchTimeout           time.Duration
	SearchBot               string
	DisableBrowserDownloads bool
	UserAgent               string
	JWTSecret               string
	ResetUsers              bool
}

func New(config Config) *server {
	// Auto-generate JWT secret if not provided
	if config.JWTSecret == "" {
		config.JWTSecret = uuid.New().String()
	}

	return &server{
		repository: NewRepository(),
		config:     &config,
		register:   make(chan *Client),
		unregister: make(chan *Client),
		clients:    make(map[uuid.UUID]*Client),
		log:        log.New(os.Stdout, "SERVER: ", log.LstdFlags|log.Lmsgprefix),
		startTime:  time.Now(),
	}
}

// Start instantiates the web server and opens the browser
func Start(config Config) {
	createBooksDirectory(config)
	router := chi.NewRouter()
	router.Use(middleware.RequestID)
	router.Use(middleware.RealIP)
	router.Use(middleware.Recoverer)

	corsConfig := cors.Options{
		AllowCredentials: true,
		AllowedOrigins:   []string{"http://127.0.0.1:5173"},
		AllowedHeaders:   []string{"*"},
		AllowedMethods:   []string{"GET", "POST", "DELETE"},
	}
	router.Use(cors.New(corsConfig).Handler)

	server := New(config)

	// Initialize user store
	userStore, err := NewUserStore(config.DownloadDir)
	if err != nil {
		server.log.Fatalf("Failed to initialize user store: %v", err)
	}

	if config.ResetUsers {
		server.log.Println("CLI: Reset flag detected. Wiping user database for a fresh start.")
		if err := userStore.Reset(); err != nil {
			server.log.Printf("ERROR: Failed to reset users: %v\n", err)
		}
	}

	server.userStore = userStore
	
	// First-boot initialization
	if !userStore.HasUsers() {
		server.log.Println("INIT: Performing first-time system initialization.")
		if err := userStore.CreateUser("admin", "defaultpassword"); err != nil {
			server.log.Printf("INIT: Failed to create default admin account: %v\n", err)
		} else {
			server.log.Println("----------------------------------------------------------------")
			server.log.Println("INIT: SUCCESS! Default administrator account created.")
			server.log.Println("INIT: Username: 'admin'")
			server.log.Println("INIT: Password: 'defaultpassword'")
			server.log.Println("INIT: IMPORTANT: Change this password in the dashboard immediately!")
			server.log.Println("----------------------------------------------------------------")
		}
	}

	routes := server.registerRoutes()

	ctx, cancel := context.WithCancel(context.Background())
	go server.startClientHub(ctx)
	server.registerGracefulShutdown(cancel)
	router.Mount(config.Basepath, routes)

	server.log.Printf("Base Path: %s\n", config.Basepath)
	server.log.Printf("OpenBooks is listening on port %v", config.Port)
	server.log.Printf("Download Directory: %s\n", config.DownloadDir)
	server.log.Printf("Open http://localhost:%v%s in your browser.", config.Port, config.Basepath)
	server.log.Fatal(http.ListenAndServe(":"+config.Port, router))
}

// The client hub is to be run in a goroutine and handles management of
// websocket client registrations.
func (server *server) startClientHub(ctx context.Context) {
	for {
		select {
		case client := <-server.register:
			server.mu.Lock()
			server.clients[client.uuid] = client
			server.mu.Unlock()
		case client := <-server.unregister:
			server.mu.Lock()
			if _, ok := server.clients[client.uuid]; ok {
				client.cancel()
				close(client.send)
				delete(server.clients, client.uuid)
			}
			server.mu.Unlock()
		case <-ctx.Done():
			server.mu.Lock()
			for _, client := range server.clients {
				client.cancel()
				close(client.send)
				delete(server.clients, client.uuid)
			}
			server.mu.Unlock()
			return
		}
	}
}

func (server *server) registerGracefulShutdown(cancel context.CancelFunc) {
	c := make(chan os.Signal, 1)
	signal.Notify(c, os.Interrupt, syscall.SIGTERM)
	go func() {
		<-c
		server.log.Println("Graceful shutdown.")
		// Close the shutdown channel. Triggering all reader/writer WS handlers to close.
		cancel()
		time.Sleep(time.Second)
		os.Exit(0)
	}()
}

func createBooksDirectory(config Config) {
	err := os.MkdirAll(filepath.Join(config.DownloadDir, "books"), os.FileMode(0755))
	if err != nil {
		panic(err)
	}
}
