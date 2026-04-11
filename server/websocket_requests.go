package server

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/evan-buss/openbooks/core"
	"github.com/evan-buss/openbooks/util"
)

// RequestHandler defines a generic handle() method that is called when a specific request type is made
type RequestHandler interface {
	handle(c *Client)
}

// messageRouter is used to parse the incoming request and respond appropriately
func (server *server) routeMessage(message Request, c *Client) {
	var obj interface{}

	switch message.MessageType {
	case SEARCH:
		obj = new(SearchRequest)
	case DOWNLOAD:
		obj = new(DownloadRequest)
	case CONSOLE_ATTACH:
		obj = new(ConsoleAttachRequest)
	case CONSOLE_SEND:
		obj = new(ConsoleSendRequest)
	}

	err := json.Unmarshal(message.Payload, &obj)
	if err != nil {
		server.log.Printf("Invalid request payload. %s.\n", err.Error())
		c.send <- StatusResponse{
			MessageType:      STATUS,
			NotificationType: DANGER,
			Title:            "Unknown request payload.",
		}
	}

	switch message.MessageType {
	case CONNECT:
		c.startIrcConnection(server)
	case SEARCH:
		c.sendSearchRequest(obj.(*SearchRequest), server)
	case DOWNLOAD:
		c.sendDownloadRequest(obj.(*DownloadRequest))
	case CONSOLE_ATTACH:
		server.handleConsoleAttach(obj.(*ConsoleAttachRequest), c)
	case CONSOLE_SEND:
		server.handleConsoleSend(obj.(*ConsoleSendRequest), c)
	default:
		server.log.Println("Unknown request type received.")
	}
}

// handle ConnectionRequests and either connect to the server or do nothing
func (c *Client) startIrcConnection(server *server) {
	// Skip IRC connection for the hardcoded 'admin' user or if requested
	if c.irc.Username == "admin" {
		c.log.Println("Admin user identified. Bypassing direct IRC connection.")
		c.send <- ConnectionResponse{
			StatusResponse: StatusResponse{
				MessageType:      CONNECT,
				NotificationType: SUCCESS,
				Title:            "Admin Mode: System Management Active",
				Detail:           "Direct IRC access disabled for administrative security.",
			},
			Name: "admin",
		}
		return
	}

	c.log.Printf("Attempting to connect to IRC server: %s (TLS: %v) as %s", server.config.Server, server.config.EnableTLS, c.irc.Username)
	err := core.Join(c.irc, server.config.Server, server.config.EnableTLS)
	if err != nil {
		c.log.Printf("Failed to join IRC server. Error details: %v", err)
		c.send <- newErrorResponse(fmt.Sprintf("Unable to connect to IRC server: %v", err))
		return
	}
	c.log.Println("Successfully joined IRC server!")

	handler := server.NewIrcEventHandler(c)

	if server.config.Log {
		logger, _, err := util.CreateLogFile(c.irc.Username, server.config.DownloadDir)
		if err != nil {
			server.log.Println(err)
		}
		handler[core.Message] = func(text string) { logger.Println(text) }
	}

	go core.StartReader(c.ctx, c.irc, handler)

	c.send <- ConnectionResponse{
		StatusResponse: StatusResponse{
			MessageType:      CONNECT,
			NotificationType: SUCCESS,
			Title:            "Welcome, connection established.",
			Detail:           fmt.Sprintf("IRC username %s", c.irc.Username),
		},
		Name: c.irc.Username,
	}
}

// handle SearchRequests and send the query to the book server
func (c *Client) sendSearchRequest(s *SearchRequest, server *server) {
	c.lastSearchMutex.Lock()
	defer c.lastSearchMutex.Unlock()

	nextAvailableSearch := c.lastSearch.Add(server.config.SearchTimeout)

	if time.Now().Before(nextAvailableSearch) {
		remainingSeconds := time.Until(nextAvailableSearch).Seconds()
		c.send <- newRateLimitResponse(remainingSeconds)

		return
	}

	core.SearchBook(c.irc, server.config.SearchBot, s.Query)
	c.lastSearch = time.Now()

	c.send <- newStatusResponse(NOTIFY, "Search request sent.")
}

// handle DownloadRequests by sending the request to the book server
func (c *Client) sendDownloadRequest(d *DownloadRequest) {
	core.DownloadBook(c.irc, d.Book)
	c.send <- newStatusResponse(NOTIFY, "Download request received.")
}

func (server *server) handleConsoleAttach(req *ConsoleAttachRequest, c *Client) {
	// Verify the requestor is an admin
	requestor, _ := server.userStore.GetUser(c.irc.Username)
	if !requestor.IsAdmin {
		c.send <- newErrorResponse("Unauthorized: Admin privileges required for console access.")
		return
	}

	server.mu.Lock()
	defer server.mu.Unlock()

	target, exists := server.clientByUsername(req.TargetUsername)
	if !exists {
		c.send <- newErrorResponse(fmt.Sprintf("User %s is not currently connected.", req.TargetUsername))
		return
	}

	// Add the admin to the target client's observers
	target.ConsoleObservers = append(target.ConsoleObservers, c.uuid)
	c.send <- newStatusResponse(SUCCESS, fmt.Sprintf("Attached to console of %s", req.TargetUsername))
}

func (server *server) handleConsoleSend(req *ConsoleSendRequest, c *Client) {
	// Verify the requestor is an admin
	requestor, _ := server.userStore.GetUser(c.irc.Username)
	if !requestor.IsAdmin {
		c.send <- newErrorResponse("Unauthorized: Admin privileges required for console access.")
		return
	}

	server.mu.RLock()
	target, exists := server.clientByUsername(req.TargetUsername)
	server.mu.RUnlock()

	if !exists {
		c.send <- newErrorResponse(fmt.Sprintf("User %s is not currently connected.", req.TargetUsername))
		return
	}

	// Write raw IRC string to target's connection
	c.log.Printf("ADMIN (%s) sent raw IRC: %s\n", c.irc.Username, req.Raw)
	target.irc.Write([]byte(req.Raw + "\r\n"))
}
