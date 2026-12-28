package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
)

func handleRoot(w http.ResponseWriter, _ *http.Request) {
	hostname, _ := os.Hostname()
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"message":  "Hello from multi-stage Docker!",
		"hostname": hostname,
	})
}

func handleHealth(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_, _ = w.Write([]byte(`{"status":"healthy"}`))
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/", handleRoot)
	mux.HandleFunc("/health", handleHealth)
	log.Println("Go server is listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", mux))
}
