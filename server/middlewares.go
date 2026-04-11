package server

import (
	"context"
	"log"
	"net/http"

	"github.com/google/uuid"
)

type userCtxKeyType string
type uuidCtxKeyType string
type usernameCtxKeyType string

const (
	userCtxKey     userCtxKeyType     = "user-client"
	uuidCtxKey     uuidCtxKeyType     = "user-uuid"
	usernameCtxKey usernameCtxKeyType = "auth-username"
)

// requireAuth validates the JWT token from the cookie and injects
// the authenticated username into the request context.
func (server *server) requireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(tokenCookieName)
		if err != nil {
			server.log.Println("Missing auth cookie")
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		claims, err := validateToken(cookie.Value, server.config.JWTSecret)
		if err != nil {
			server.log.Printf("Invalid token: %v\n", err)
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		// Verify the user still exists in the store
		if _, exists := server.userStore.GetUser(claims.Username); !exists {
			server.log.Printf("Token user not found: %s\n", claims.Username)
			w.WriteHeader(http.StatusUnauthorized)
			return
		}

		ctx := context.WithValue(r.Context(), usernameCtxKey, claims.Username)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// requireAdmin ensures that the authenticated user has administrative privileges.
func (server *server) requireAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		username := getUsernameFromCtx(r.Context())
		user, exists := server.userStore.GetUser(username)
		// Hardcoded override for user "admin"
		isAdmin := (exists && user.IsAdmin) || username == "admin"
		if !isAdmin {
			server.log.Printf("Unauthorized admin access attempt by: %s\n", username)
			w.WriteHeader(http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// getUsernameFromCtx extracts the authenticated username from the request context.
func getUsernameFromCtx(ctx context.Context) string {
	username, ok := ctx.Value(usernameCtxKey).(string)
	if !ok {
		return ""
	}
	return username
}

// getClient should only be called when requireAuth is in the middleware chain.
func (server *server) getClient(ctx context.Context) *Client {

	user := getUUID(ctx)
	if user == uuid.Nil {
		return nil
	}

	if client, ok := server.clients[user]; ok {
		return client
	}

	return nil
}

func getUUID(ctx context.Context) uuid.UUID {
	uid, ok := ctx.Value(uuidCtxKey).(uuid.UUID)
	if !ok {
		log.Println("Unable to find user.")
	}
	return uid
}
