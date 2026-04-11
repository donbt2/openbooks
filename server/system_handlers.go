package server

import (
	"encoding/json"
	"net/http"
	"os"
	"runtime"
	"time"

	"github.com/shirou/gopsutil/v3/cpu"
	"github.com/shirou/gopsutil/v3/disk"
	"github.com/shirou/gopsutil/v3/host"
	"github.com/shirou/gopsutil/v3/mem"
)

type SystemMetrics struct {
	CPUUsage    float64 `json:"cpuUsage"`
	MemoryTotal uint64  `json:"memoryTotal"`
	MemoryUsed  uint64  `json:"memoryUsed"`
	MemoryFree  uint64  `json:"memoryFree"`
	DiskTotal   uint64  `json:"diskTotal"`
	DiskUsed    uint64  `json:"diskUsed"`
	DiskFree    uint64  `json:"diskFree"`
	Uptime      int64   `json:"uptime"`
	OS          string  `json:"os"`
	Platform    string  `json:"platform"`
	GoVersion   string  `json:"goVersion"`
	NumGoroutine int    `json:"numGoroutine"`
}

func (server *server) systemMetricsHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		metrics := SystemMetrics{
			GoVersion:    runtime.Version(),
			NumGoroutine: runtime.NumGoroutine(),
			Uptime:       int64(time.Since(server.startTime).Seconds()),
		}

		// CPU Usage
		if cpuStats, err := cpu.Percent(0, false); err == nil && len(cpuStats) > 0 {
			metrics.CPUUsage = cpuStats[0]
		}

		// Virtual Memory
		if vmem, err := mem.VirtualMemory(); err == nil {
			metrics.MemoryTotal = vmem.Total
			metrics.MemoryUsed = vmem.Used
			metrics.MemoryFree = vmem.Free
		}

		// Disk Usage (of the download directory)
		if diskStats, err := disk.Usage(server.config.DownloadDir); err == nil {
			metrics.DiskTotal = diskStats.Total
			metrics.DiskUsed = diskStats.Used
			metrics.DiskFree = diskStats.Free
		}

		// Host Info
		if hostInfo, err := host.Info(); err == nil {
			metrics.OS = hostInfo.OS
			metrics.Platform = hostInfo.Platform
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(metrics)
	}
}

func (server *server) restartHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		server.log.Println("ADMIN: System restart requested. Container will restart if policy allows.")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Server is restarting..."})

		// Give the response time to be sent
		go func() {
			time.Sleep(time.Second)
			os.Exit(0)
		}()
	}
}

func (server *server) shutdownHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		server.log.Println("ADMIN: System shutdown requested.")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(map[string]string{"message": "Server is shutting down..."})

		go func() {
			time.Sleep(time.Second)
			os.Exit(0)
		}()
	}
}
