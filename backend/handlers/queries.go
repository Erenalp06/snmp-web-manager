package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"
	"snmp-yeniden/backend/services"

	"github.com/gorilla/mux"
)

type QueryRequest struct {
	Name  string            `json:"name"`
	OID   string            `json:"oid"`
	Type  models.QueryType  `json:"type"`
}

func GetQueries(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var queries []models.Query
	config.DB.Where("asset_id = ?", assetID).Preload("Asset").Order("created_at DESC").Find(&queries)
	json.NewEncoder(w).Encode(queries)
}

func ExecuteQuery(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var asset models.Asset
	if err := config.DB.Preload("Credential").First(&asset, assetID).Error; err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	var req QueryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Type != models.QueryTypeGET && req.Type != models.QueryTypeWALK {
		http.Error(w, "Invalid query type", http.StatusBadRequest)
		return
	}

	// Execute SNMP query
	result, err := services.ExecuteSNMPQuery(asset, asset.Credential, req.OID, req.Type, asset.ID)
	
	query := models.Query{
		AssetID: asset.ID,
		Name:    req.Name,
		OID:     req.OID,
		Type:    req.Type,
		Success: err == nil,
	}

	if err != nil {
		query.ErrorMsg = err.Error()
		query.Result = ""
	} else {
		query.Result = result
		query.ErrorMsg = ""
	}

	if err := config.DB.Create(&query).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Asset").First(&query, query.ID)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(query)
}

func GetQuery(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var query models.Query
	if err := config.DB.Preload("Asset").First(&query, id).Error; err != nil {
		http.Error(w, "Query not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(query)
}

func DeleteQuery(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.Query{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

