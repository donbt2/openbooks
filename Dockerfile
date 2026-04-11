# STAGE 1: Build the React Frontend
FROM node:18-alpine AS frontend-builder
WORKDIR /app
COPY server/app/package*.json ./server/app/
WORKDIR /app/server/app
RUN npm install
COPY server/app/ .
RUN npm run build

# STAGE 2: Build the Go Backend
FROM golang:1.21-alpine AS backend-builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
# Copy the built frontend from Stage 1 into the Go source tree for embedding
COPY --from=frontend-builder /app/server/app/dist ./server/app/dist
WORKDIR /app/cmd/openbooks
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o openbooks .

# STAGE 3: Final Lightweight Image
FROM alpine:latest
RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app
COPY --from=backend-builder /app/cmd/openbooks/openbooks .

# Create data directory for books and user database
RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 5228

# Set default environment variables
ENV PORT=5228
ENV DATA_DIR=/app/data

# Run OpenBooks in server mode, pointing to the persistent data volume
ENTRYPOINT ["./openbooks", "server", "--dir", "/app/data", "--port", "5228"]
