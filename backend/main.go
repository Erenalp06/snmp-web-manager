package main

import (
	"log"
	"net/http"
	"os"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/handlers"

	"github.com/gorilla/mux"
	gorillaHandlers "github.com/gorilla/handlers"
)

func main() {
	config.InitDB()

	r := mux.NewRouter()

	// CORS middleware
	corsHandler := gorillaHandlers.CORS(
		gorillaHandlers.AllowedOrigins([]string{"*"}),
		gorillaHandlers.AllowedMethods([]string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}),
		gorillaHandlers.AllowedHeaders([]string{"Content-Type"}),
	)(r)

	// API routes
	api := r.PathPrefix("/api").Subrouter()

	// Credentials
	api.HandleFunc("/credentials", handlers.GetCredentials).Methods("GET")
	api.HandleFunc("/credentials", handlers.CreateCredential).Methods("POST")
	api.HandleFunc("/credentials/{id}", handlers.GetCredential).Methods("GET")
	api.HandleFunc("/credentials/{id}", handlers.UpdateCredential).Methods("PUT")
	api.HandleFunc("/credentials/{id}", handlers.DeleteCredential).Methods("DELETE")

	// Discovery
	api.HandleFunc("/discovery", handlers.RunDiscovery).Methods("POST")

	// Assets
	api.HandleFunc("/assets", handlers.GetAssets).Methods("GET")
	api.HandleFunc("/assets/{id}", handlers.GetAsset).Methods("GET")
	api.HandleFunc("/assets/{id}", handlers.DeleteAsset).Methods("DELETE")
	api.HandleFunc("/assets/{id}/config", handlers.GetAssetConfig).Methods("GET")
	api.HandleFunc("/assets/{id}/config", handlers.UpdateAssetConfig).Methods("PUT")
	api.HandleFunc("/assets/{id}/template", handlers.UpdateAssetTemplate).Methods("PUT")

	// OID Aliases
	api.HandleFunc("/assets/{assetId}/oid-aliases", handlers.GetOIDAliases).Methods("GET")
	api.HandleFunc("/assets/{assetId}/oid-aliases", handlers.CreateOIDAlias).Methods("POST")
	api.HandleFunc("/oid-aliases/{id}", handlers.UpdateOIDAlias).Methods("PUT")
	api.HandleFunc("/oid-aliases/{id}", handlers.DeleteOIDAlias).Methods("DELETE")

	// OID Mappings
	api.HandleFunc("/assets/{assetId}/oid-mappings", handlers.GetOIDMappings).Methods("GET")
	api.HandleFunc("/assets/{assetId}/oid-mappings", handlers.CreateOIDMapping).Methods("POST")
	api.HandleFunc("/assets/{assetId}/oid-mappings/apply-template", handlers.ApplyTemplate).Methods("POST")
	api.HandleFunc("/oid-mappings/{id}", handlers.UpdateOIDMapping).Methods("PUT")
	api.HandleFunc("/oid-mappings/{id}", handlers.DeleteOIDMapping).Methods("DELETE")

	// Templates
	api.HandleFunc("/templates", handlers.GetTemplates).Methods("GET")
	api.HandleFunc("/templates", handlers.CreateTemplate).Methods("POST")
	api.HandleFunc("/templates/{id}", handlers.GetTemplate).Methods("GET")
	api.HandleFunc("/templates/{id}", handlers.UpdateTemplate).Methods("PUT")
	api.HandleFunc("/templates/{id}", handlers.DeleteTemplate).Methods("DELETE")

	// Queries
	api.HandleFunc("/assets/{assetId}/queries", handlers.GetQueries).Methods("GET")
	api.HandleFunc("/assets/{assetId}/queries", handlers.ExecuteQuery).Methods("POST")
	api.HandleFunc("/queries/{id}", handlers.GetQuery).Methods("GET")
	api.HandleFunc("/queries/{id}", handlers.DeleteQuery).Methods("DELETE")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	log.Fatal(http.ListenAndServe(":"+port, corsHandler))
}

